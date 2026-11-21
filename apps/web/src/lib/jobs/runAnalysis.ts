import { createAdminClient } from "@/lib/supabase/admin";
import { analyzeVideo, describeError, withRetry } from "@/lib/gemini/analyze";
import { validateReport } from "@/lib/gemini/report";
import { extractTags } from "@/lib/gemini/tags";
import { PROMPT_VERSION } from "@/lib/gemini/prompt";
import { TAG_TAXONOMY_VERSION } from "@frame/core/taxonomy/tags";
import { TAGS_ENABLED } from "@/lib/flags";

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

    const model = process.env.GEMINI_MODEL ?? "gemini-3.5-flash";
    const { rawText: rawResponse, usedModel } = await analyzeVideo({
      bytes: blob,
      mimeType: video.mime_type ?? "video/mp4",
      model,
      goal: video.analysis_goal,
      beltLevel: video.belt_level,
      giType: video.gi_type,
      startingPosition: video.starting_position,
    });

    // Persist the raw output and the model that actually produced it (it can
    // differ from the configured one if we fell back during an outage).
    await admin
      .from("analysis_jobs")
      .update({ raw_response: rawResponse, model_name: usedModel })
      .eq("id", jobId);

    const validation = await validateReport(rawResponse, usedModel);
    if (!validation.ok) {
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

    const report = validation.report;

    const { data: reportRow, error: reportErr } = await admin
      .from("analysis_reports")
      .insert({
        video_id: videoId,
        job_id: jobId,
        user_id: video.user_id,
        summary: report.summary,
        athlete_profile_assumption: report.athlete_profile_assumption ?? null,
        overall_pattern: report.overall_pattern,
        priority_focus: report.priority_focus,
        next_training_focus: report.next_training_focus,
        caveats: report.caveats ?? [],
      })
      .select("id")
      .single();
    if (reportErr || !reportRow) {
      throw new Error(reportErr?.message ?? "Could not save the report.");
    }

    if (report.insights.length > 0) {
      const insightRows = report.insights.map((insight, index) => ({
        report_id: reportRow.id,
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
      const { error: insightErr } = await admin
        .from("report_insights")
        .insert(insightRows);
      if (insightErr) {
        throw new Error(insightErr.message);
      }
    }

    await admin
      .from("analysis_jobs")
      .update({
        status: "completed",
        completed_at: new Date().toISOString(),
        processing_ms: Date.now() - startedAt,
      })
      .eq("id", jobId);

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
  } catch (err) {
    const message = describeError(err) || "Analysis failed.";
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
