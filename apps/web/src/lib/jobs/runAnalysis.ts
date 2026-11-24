import { createAdminClient } from "@/lib/supabase/admin";
import { logError, logWarn } from "@/lib/log";
import { isMissingColumnError } from "@/lib/db";
import { analyzeVideo, describeError, withRetry } from "@/lib/gemini/analyze";
import { validateReport } from "@/lib/gemini/report";
import { extractTags } from "@/lib/gemini/tags";
import { extractTitle } from "@/lib/gemini/titles";
import { PROMPT_VERSION, type IdentityPromptInput } from "@/lib/gemini/prompt";
import { TAG_TAXONOMY_VERSION } from "@frame/core/taxonomy/tags";
import { enforceAttribution } from "@frame/core/athlete/attribution";
import type { AthleteIdentityMode } from "@frame/core/schema/athleteIdentity";
import { TAGS_ENABLED, LIBRARY_EDITING, ATHLETE_ID_ENABLED } from "@/lib/flags";

// Orchestrates one analysis run in the background (not awaited by the route):
// download the video → Gemini pipeline → validate (with one repair pass) →
// persist the report + insights. The raw model output is stored as soon as it
// arrives, so it survives even if validation or persistence fails afterward.
//
// Contract: ALWAYS end the job in "completed" or "failed" — never leave it
// "processing". Uses the service-role client (no user session here).
export async function runAnalysis(jobId: string, videoId: string): Promise<void> {
  const admin = createAdminClient();
  const startedAt = Date.now();

  try {
    const { data: video, error: videoErr } = await admin
      .from("videos")
      .select(
        "user_id, storage_path, mime_type, analysis_goal, belt_level, gi_type, starting_position",
      )
      .eq("id", videoId)
      .single();
    if (videoErr || !video) {
      throw new Error(videoErr?.message ?? "Video not found.");
    }

    const { data: blob, error: downloadErr } = await withRetry(() =>
      admin.storage.from("rolls").download(video.storage_path),
    );
    if (downloadErr || !blob) {
      throw new Error(downloadErr?.message ?? "Could not download the video.");
    }

    // Athlete-identity snapshot frozen on THIS job (flag-gated). Drives subject
    // attribution in the prompt and attaches the ring-marked reference still.
    type IdentitySnapshot = {
      mode?: AthleteIdentityMode;
      anchor_seconds?: number | null;
      anchor_x_norm?: number | null;
      anchor_y_norm?: number | null;
      description?: string | null;
      reference_frame_path?: string | null;
    };
    let identityVersion: number | null = null;
    let identityMode: AthleteIdentityMode | undefined;
    let identity: IdentityPromptInput | undefined;
    let referenceFrame: { bytes: Blob; mimeType: string } | undefined;
    if (ATHLETE_ID_ENABLED) {
      const { data: job } = await admin
        .from("analysis_jobs")
        .select("identity_version, identity_snapshot")
        .eq("id", jobId)
        .maybeSingle();
      identityVersion = job?.identity_version ?? null;
      const snap = (job?.identity_snapshot as IdentitySnapshot | null) ?? null;
      if (snap?.mode) {
        identityMode = snap.mode;
        identity = {
          mode: snap.mode,
          description: snap.description ?? null,
          anchorSeconds: snap.anchor_seconds ?? null,
          anchorXNorm: snap.anchor_x_norm ?? null,
          anchorYNorm: snap.anchor_y_norm ?? null,
        };
        if (snap.mode === "frame_anchor" && snap.reference_frame_path) {
          const { data: frameBlob } = await admin.storage
            .from("rolls")
            .download(snap.reference_frame_path);
          if (frameBlob) {
            referenceFrame = {
              bytes: frameBlob,
              mimeType: frameBlob.type || "image/webp",
            };
          }
        }
      }
    }

    const model = process.env.GEMINI_MODEL ?? "gemini-3.5-flash";
    const { rawText: rawResponse, usedModel } = await analyzeVideo({
      bytes: blob,
      mimeType: video.mime_type ?? "video/mp4",
      model,
      goal: video.analysis_goal,
      beltLevel: video.belt_level,
      giType: video.gi_type,
      startingPosition: video.starting_position,
      identity,
      referenceFrame,
    });

    // Persist the raw output and the model that actually produced it (it can
    // differ from the configured one if we fell back during an outage).
    await admin
      .from("analysis_jobs")
      .update({ raw_response: rawResponse, model_name: usedModel })
      .eq("id", jobId);

    const validation = await validateReport(rawResponse, usedModel);
    if (!validation.ok) {
      logError("analysis", "report validation failed", {
        jobId,
        videoId,
        model: usedModel,
        issues: validation.validationErrors.length,
      });
      await admin
        .from("analysis_jobs")
        .update({
          status: "failed",
          validation_errors: validation.validationErrors,
          error_message:
            "The model output could not be validated into the expected report format.",
          completed_at: new Date().toISOString(),
          processing_ms: Date.now() - startedAt,
        })
        .eq("id", jobId);
      return;
    }

    // Deterministic guardrail (persisted): never present personal coaching the
    // identity hint doesn't support. A no-op when there is no identity snapshot.
    const report = identityMode
      ? enforceAttribution(validation.report, identityMode)
      : validation.report;

    // The 0006 attribution columns are additive + flag-gated: with the flag off
    // they are never written (so the app runs without migration 0006), and with
    // the flag on a stale schema cache can't block the core report — we retry the
    // insert without them. Mirrors the analyze-route job insert.
    const baseReport = {
      video_id: videoId,
      job_id: jobId,
      user_id: video.user_id,
      summary: report.summary,
      athlete_profile_assumption: report.athlete_profile_assumption ?? null,
      overall_pattern: report.overall_pattern,
      priority_focus: report.priority_focus,
      next_training_focus: report.next_training_focus,
      caveats: report.caveats ?? [],
    };
    let { data: reportRow, error: reportErr } = await admin
      .from("analysis_reports")
      .insert({
        ...baseReport,
        ...(ATHLETE_ID_ENABLED
          ? {
              identity_version: identityVersion,
              subject_attribution: report.subject_attribution ?? null,
            }
          : {}),
      })
      .select("id")
      .single();
    if (reportErr && ATHLETE_ID_ENABLED && isMissingColumnError(reportErr)) {
      logWarn("analysis", "attribution columns not visible; retrying report insert without them", {
        jobId,
        error: reportErr.message,
      });
      ({ data: reportRow, error: reportErr } = await admin
        .from("analysis_reports")
        .insert(baseReport)
        .select("id")
        .single());
    }
    if (reportErr || !reportRow) {
      throw new Error(reportErr?.message ?? "Could not save the report.");
    }
    const reportId = reportRow.id;

    if (report.insights.length > 0) {
      const baseRows = report.insights.map((insight, index) => ({
        report_id: reportId,
        user_id: video.user_id,
        ordinal: index + 1,
        timestamp: insight.timestamp,
        position: insight.position,
        event: insight.event,
        what_happened: insight.what_happened,
        likely_cause: insight.likely_cause,
        correction: insight.correction,
        drill: insight.drill,
        confidence: insight.confidence,
        visibility_notes: insight.visibility_notes ?? null,
      }));
      const insightRows = baseRows.map((row, index) => ({
        ...row,
        ...(ATHLETE_ID_ENABLED
          ? {
              perspective: report.insights[index].perspective ?? null,
              attribution_status: report.insights[index].attribution_status ?? null,
            }
          : {}),
      }));
      let { error: insightErr } = await admin
        .from("report_insights")
        .insert(insightRows);
      if (insightErr && ATHLETE_ID_ENABLED && isMissingColumnError(insightErr)) {
        logWarn("analysis", "attribution columns not visible; retrying insight insert without them", {
          jobId,
          error: insightErr.message,
        });
        ({ error: insightErr } = await admin
          .from("report_insights")
          .insert(baseRows));
      }
      if (insightErr) {
        throw new Error(insightErr.message);
      }
    }

    // Guard on status so a job already failed by the stale-job sweep can't be
    // resurrected by a late finish. If it matched no row, the job is no longer
    // "processing" — drop the report we just wrote rather than leave it orphaned
    // under a failed job (its insights cascade with it), and stop here.
    const { data: completed } = await admin
      .from("analysis_jobs")
      .update({
        status: "completed",
        completed_at: new Date().toISOString(),
        processing_ms: Date.now() - startedAt,
      })
      .eq("id", jobId)
      .eq("status", "processing")
      .select("id")
      .maybeSingle();
    if (!completed) {
      await admin.from("analysis_reports").delete().eq("id", reportId);
      return;
    }

    // Full-roll library tags — additive and best-effort. Parsed from the SAME
    // response (no extra Gemini call) and written AFTER the job is completed, in
    // its own try/catch, so a tag failure can never fail an already-saved
    // report. Gated by the feature flag for easy rollback.
    if (TAGS_ENABLED) {
      try {
        const tags = extractTags(rawResponse);
        // Idempotent replace of this video's tag set.
        await admin.from("roll_tags").delete().eq("video_id", videoId);
        if (tags.length > 0) {
          await admin.from("roll_tags").insert(
            tags.map((t) => ({
              video_id: videoId,
              user_id: video.user_id,
              category: t.category,
              slug: t.slug,
              confidence: t.confidence,
              evidence_seconds: t.evidence_seconds,
              evidence_note: t.evidence_note,
              source_job_id: jobId,
              taxonomy_version: TAG_TAXONOMY_VERSION,
              prompt_version: PROMPT_VERSION,
            })),
          );
        }
      } catch {
        // Tags are additive; a failure here must never touch the saved report.
      }
    }

    // Roll title — additive and best-effort, parsed from the SAME response. We
    // ALWAYS record the suggestion (so the detail page can offer it later), then
    // auto-apply it ONLY to a title the user never touched, via a race-safe
    // conditional update: a user who renamed during analysis has title_source
    // 'user', so the guarded UPDATE is a no-op and their title is preserved. On
    // reanalysis the guard also protects an already-applied 'ai' title.
    if (LIBRARY_EDITING) {
      try {
        const aiTitle = extractTitle(rawResponse);
        if (aiTitle) {
          await admin
            .from("videos")
            .update({ ai_title_suggestion: aiTitle })
            .eq("id", videoId);
          await admin
            .from("videos")
            .update({
              title: aiTitle,
              title_source: "ai",
              title_updated_at: new Date().toISOString(),
            })
            .eq("id", videoId)
            .eq("user_id", video.user_id)
            .eq("title_source", "filename");
        }
      } catch {
        // Title is additive; a failure here must never touch the saved report.
      }
    }
  } catch (err) {
    const message = describeError(err) || "Analysis failed.";
    logError("analysis", "analysis run failed", { jobId, videoId, error: message });
    await admin
      .from("analysis_jobs")
      .update({
        status: "failed",
        error_message: message,
        completed_at: new Date().toISOString(),
        processing_ms: Date.now() - startedAt,
      })
      .eq("id", jobId);
  }
}
