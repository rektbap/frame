import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTranslations, getFormatter, getLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { type InsightRating } from "@frame/core/constants";
import { timecodeToSeconds } from "@frame/core/format";
import { BeltChip } from "@/components/BeltChip";
import { ReportPlayer } from "@/components/ReportPlayer";
import {
  InsightCard,
  type InsightFeedbackView,
  type ReportInsightView,
} from "@/components/InsightCard";
import { DetectedTags } from "@/components/tags/DetectedTags";
import type {
  EditorAiTag,
  EditorOverride,
} from "@/components/tags/TagManagerDialog";
import { EditableRollTitle } from "@/components/title/EditableRollTitle";
import { DeleteRoll } from "@/components/DeleteRoll";
import { AITitleSuggestion } from "@/components/title/AITitleSuggestion";
import type { TitleSource } from "@/components/title/TitleProvenance";
import {
  TAGS_ENABLED,
  LIBRARY_EDITING,
  LOCALES_ENABLED,
  ATHLETE_ID_ENABLED,
} from "@/lib/flags";
import {
  RollIdentityPanel,
  type RollIdentityState,
} from "@/components/athlete/RollIdentityPanel";
import type { AthleteIdentityMode } from "@frame/core/schema/athleteIdentity";
import { getOrCreateReportTranslation } from "@/lib/report-localization/translate";
import { ReportTranslationNotice } from "@/components/report/ReportTranslationNotice";
import {
  effectiveTagsFor,
  type RawOverride,
} from "@/lib/videos/effectiveTags";
import { tagLabel } from "@frame/core/taxonomy/tags";
import type { RollTagLite, EffectiveTagLite } from "@frame/core/types";

type VideoView = {
  id: string;
  title: string;
  storage_path: string;
  analysis_goal: string;
  belt_level: string | null;
  gi_type: string | null;
  starting_position: string | null;
  created_at: string;
  // Present only when LIBRARY_EDITING (columns exist after migration 0004).
  title_source?: TitleSource | null;
  ai_title_suggestion?: string | null;
};

type ReportView = {
  id: string;
  job_id: string;
  summary: string;
  athlete_profile_assumption: string | null;
  overall_pattern: string;
  priority_focus: string;
  next_training_focus: string;
  caveats: string[] | null;
  created_at: string;
  // Present only when ATHLETE_ID_ENABLED (columns exist after migration 0006).
  identity_version?: number | null;
  subject_attribution?: { status?: string } | null;
};

const SIGNED_URL_TTL = 60 * 60; // 1 hour

function SectionLabel({ children }: { children: string }) {
  return <p className="text-xs font-medium text-muted">{children}</p>;
}

function Eyebrow({ children }: { children: string }) {
  return (
    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
      {children}
    </p>
  );
}

export default async function VideoReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const t = await getTranslations("report");
  const tGoals = await getTranslations("goals");
  const tGi = await getTranslations("gi");
  const tI18n = await getTranslations("reportI18n");
  const format = await getFormatter();
  const locale = (await getLocale()) as "en" | "fr";
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const videoColumns = LIBRARY_EDITING
    ? "id, title, storage_path, analysis_goal, belt_level, gi_type, starting_position, created_at, title_source, ai_title_suggestion"
    : "id, title, storage_path, analysis_goal, belt_level, gi_type, starting_position, created_at";
  // video + report are independent (both key off the roll id) → fetch concurrently.
  // The report uses base columns only (always present); the 0006 attribution
  // columns are fetched separately + best-effort below, so a missing column or a
  // stale PostgREST schema cache can never blank out the report view.
  const [videoRes, reportRes] = await Promise.all([
    supabase.from("videos").select(videoColumns).eq("id", id).maybeSingle(),
    supabase
      .from("analysis_reports")
      .select(
        "id, job_id, summary, athlete_profile_assumption, overall_pattern, priority_focus, next_training_focus, caveats, created_at",
      )
      .eq("video_id", id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  const video = videoRes.data as VideoView | null;
  if (!video) {
    notFound();
  }
  const report = reportRes.data as ReportView | null;

  let insights: ReportInsightView[] = [];
  const feedbackByInsight: Record<string, InsightFeedbackView> = {};
  if (report) {
    // insights + report-level attribution are independent → fetch concurrently.
    // The attribution query is best-effort: swallowed if the 0006 columns aren't
    // visible yet (stale schema cache / partial migration), leaving the core
    // report + insights intact.
    const [insightsRes, reportAttrRes] = await Promise.all([
      supabase
        .from("report_insights")
        .select(
          "id, ordinal, timestamp, position, event, what_happened, likely_cause, correction, drill, confidence, visibility_notes",
        )
        .eq("report_id", report.id)
        .order("ordinal", { ascending: true }),
      ATHLETE_ID_ENABLED
        ? supabase
            .from("analysis_reports")
            .select("identity_version, subject_attribution")
            .eq("id", report.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);
    insights = (insightsRes.data ?? []) as ReportInsightView[];

    const reportAttr = reportAttrRes.data as {
      identity_version?: number | null;
      subject_attribution?: { status?: string } | null;
    } | null;
    if (reportAttr) {
      report.identity_version = reportAttr.identity_version ?? null;
      report.subject_attribution = reportAttr.subject_attribution ?? null;
    }

    if (insights.length > 0) {
      const ids = insights.map((i) => i.id);
      // feedback + per-insight attribution both key off the insight ids.
      const [feedbackRes, attrRowsRes] = await Promise.all([
        supabase
          .from("insight_feedback")
          .select("insight_id, rating, comment")
          .in("insight_id", ids),
        ATHLETE_ID_ENABLED
          ? supabase
              .from("report_insights")
              .select("id, perspective, attribution_status")
              .in("id", ids)
          : Promise.resolve({ data: null }),
      ]);

      const rows = (feedbackRes.data ?? []) as Array<{
        insight_id: string;
        rating: InsightRating;
        comment: string | null;
      }>;
      for (const row of rows) {
        feedbackByInsight[row.insight_id] = {
          rating: row.rating,
          comment: row.comment,
        };
      }

      const attrRows = attrRowsRes.data as Array<{
        id: string;
        perspective: ReportInsightView["perspective"];
        attribution_status: ReportInsightView["attribution_status"];
      }> | null;
      if (attrRows) {
        const byId = new Map(attrRows.map((r) => [r.id, r]));
        insights = insights.map((i) => {
          const a = byId.get(i.id);
          return a
            ? {
                ...i,
                perspective: a.perspective,
                attribution_status: a.attribution_status,
              }
            : i;
        });
      }
    }
  }

  // Library tags for this roll (only the reliable ones). RLS already limits to
  // the owner; one scoped query, no full-report fetch.
  let detailTags: EffectiveTagLite[] = [];
  let tagsAttempted = false;
  let editorAiTags: EditorAiTag[] = [];
  let editorOverrides: EditorOverride[] = [];
  if (TAGS_ENABLED && report) {
    const { data: tagData } = await supabase
      .from("roll_tags")
      .select("video_id, category, slug, confidence, evidence_seconds")
      .eq("video_id", id)
      .in("confidence", ["high", "medium"]);
    const aiRows = (tagData ?? []) as RollTagLite[];
    let overrideRows: RawOverride[] = [];
    if (LIBRARY_EDITING) {
      const { data: ovData } = await supabase
        .from("user_tag_overrides")
        .select("category, action, normalized_key, slug, label, is_custom")
        .eq("video_id", id);
      overrideRows = (ovData ?? []) as RawOverride[];
    }
    detailTags = effectiveTagsFor(aiRows, overrideRows, locale);
    editorAiTags = aiRows.map((r) => ({
      category: r.category,
      slug: r.slug,
      label: tagLabel(r.slug, locale),
      evidence_seconds: r.evidence_seconds,
    }));
    editorOverrides = overrideRows;
    // Was a tag-capable analysis ever run for this roll? (v1 predates tagging,
    // so a v1 roll with no tags should offer backfill, not claim "none found".)
    const { data: jobRow } = await supabase
      .from("analysis_jobs")
      .select("prompt_version")
      .eq("id", report.job_id)
      .maybeSingle();
    tagsAttempted = !!jobRow && jobRow.prompt_version !== "v1";
  }

  const { data: signed } = await supabase.storage
    .from("rolls")
    .createSignedUrl(video.storage_path, SIGNED_URL_TTL);
  const videoUrl = signed?.signedUrl ?? null;

  // Athlete identity (flag-gated). Staleness is DERIVED: the report carries the
  // identity version it ran for, compared to the row's current version — so an
  // edit (which bumps the version) marks the existing report stale with no extra
  // write, and a late job renders stale rather than masquerading as current.
  let identityPanel: {
    state: RollIdentityState;
    mode: AthleteIdentityMode | null;
    description: string | null;
    anchorSeconds: number | null;
    anchorXNorm: number | null;
    anchorYNorm: number | null;
  } | null = null;
  if (ATHLETE_ID_ENABLED) {
    const { data: idData } = await supabase
      .from("roll_athlete_identity")
      .select(
        "version, mode, anchor_seconds, anchor_x_norm, anchor_y_norm, description",
      )
      .eq("video_id", id)
      .maybeSingle();
    const idRow = idData as {
      version: number;
      mode: AthleteIdentityMode;
      anchor_seconds: number | null;
      anchor_x_norm: number | null;
      anchor_y_norm: number | null;
      description: string | null;
    } | null;

    let identityState: RollIdentityState | null = null;
    if (!idRow) {
      identityState = report ? "legacy" : null;
    } else if (idRow.mode === "general") {
      identityState = "general";
    } else if (report) {
      const stale =
        report.identity_version == null ||
        report.identity_version !== idRow.version;
      const status = report.subject_attribution?.status;
      identityState = stale
        ? "stale"
        : status === "uncertain" || status === "unavailable"
          ? "uncertain"
          : "supported";
    } else {
      identityState = "pending";
    }

    if (identityState) {
      identityPanel = {
        state: identityState,
        mode: idRow?.mode ?? null,
        description: idRow?.description ?? null,
        anchorSeconds: idRow?.anchor_seconds ?? null,
        anchorXNorm: idRow?.anchor_x_norm ?? null,
        anchorYNorm: idRow?.anchor_y_norm ?? null,
      };
    }
  }

  const giLabel = video.gi_type
    ? video.gi_type === "no_gi"
      ? tGi("no_gi")
      : tGi("gi")
    : null;
  const goalLabel = tGoals(video.analysis_goal);

  // French localization of an existing report: text-only, cached, never a
  // re-analysis. Canonical IDs (ordinal/timestamp/confidence) always come from
  // the source rows; only the prose is swapped. On failure we keep the English
  // report visible and surface a localized retry (translationFailed).
  let displayReport = report;
  let displayInsights = insights;
  let translationFailed = false;
  let translated = false;
  if (LOCALES_ENABLED && locale === "fr" && report) {
    const tr = await getOrCreateReportTranslation(report.id);
    if (tr.status === "ready") {
      translated = true;
      displayReport = {
        ...report,
        summary: tr.report.summary,
        athlete_profile_assumption: tr.report.athlete_profile_assumption,
        overall_pattern: tr.report.overall_pattern,
        priority_focus: tr.report.priority_focus,
        next_training_focus: tr.report.next_training_focus,
        caveats: tr.report.caveats,
      };
      displayInsights = insights.map((ins, i) => {
        const ti = tr.report.insights[i];
        return ti
          ? {
              ...ins,
              position: ti.position,
              event: ti.event,
              what_happened: ti.what_happened,
              likely_cause: ti.likely_cause,
              correction: ti.correction,
              drill: ti.drill,
              visibility_notes: ti.visibility_notes,
            }
          : ins;
      });
    } else {
      translationFailed = true;
    }
  }

  const moments = insights.map((insight) => ({
    ordinal: insight.ordinal,
    timestamp: insight.timestamp,
    seconds: timecodeToSeconds(insight.timestamp),
  }));

  return (
    <div className="mx-auto w-full max-w-[1240px] px-6 py-8 sm:px-8">
      <Link
        href="/dashboard"
        className="frame-focus-ring rounded-[var(--round-control)] text-sm font-medium underline-offset-4 hover:underline"
        style={{ color: "var(--frame-link)" }}
      >
        ← {t("back")}
      </Link>

      <header className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          {LIBRARY_EDITING ? (
            <EditableRollTitle
              videoId={video.id}
              title={video.title}
              source={video.title_source ?? "legacy"}
            />
          ) : (
            <h1 className="min-w-0 break-words text-[26px] font-bold leading-tight tracking-tight text-ink sm:text-[32px]">
              {video.title}
            </h1>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-secondary">
            {video.belt_level && <BeltChip belt={video.belt_level} />}
            {giLabel && (
              <span className="rounded-[var(--round-chip)] border border-line px-2.5 py-1 text-secondary">
                {giLabel}
              </span>
            )}
            <span>{goalLabel}</span>
            <span className="text-muted">·</span>
            <span className="text-muted">
              {format.dateTime(new Date(video.created_at), {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </span>
          </div>
        </div>
        <DeleteRoll videoId={video.id} title={video.title} />
      </header>

      {identityPanel && (
        <RollIdentityPanel
          videoId={video.id}
          videoSrc={videoUrl}
          state={identityPanel.state}
          mode={identityPanel.mode}
          description={identityPanel.description}
          anchorSeconds={identityPanel.anchorSeconds}
          anchorXNorm={identityPanel.anchorXNorm}
          anchorYNorm={identityPanel.anchorYNorm}
        />
      )}

      {LIBRARY_EDITING &&
        video.ai_title_suggestion &&
        video.ai_title_suggestion !== video.title && (
          <AITitleSuggestion
            videoId={video.id}
            suggestion={video.ai_title_suggestion}
          />
        )}

      {report ? (
        <>
          {translationFailed && (
            <ReportTranslationNotice reportId={report.id} />
          )}
          {translated && (
            <p className="mt-5 text-xs text-muted">{tI18n("translatedNote")}</p>
          )}
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              {videoUrl ? (
                <ReportPlayer videoUrl={videoUrl} moments={moments} />
              ) : (
                <div className="flex aspect-video items-center justify-center rounded-[var(--round-surface)] border border-line bg-black text-sm text-muted">
                  {t("videoUnavailable")}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-6 lg:col-span-5">
              <section>
                <SectionLabel>{t("summary")}</SectionLabel>
                <p className="mt-2 text-[15px] leading-relaxed text-ink">
                  {displayReport!.summary}
                </p>
                {displayReport!.athlete_profile_assumption && (
                  <p className="mt-2 text-sm italic leading-relaxed text-muted">
                    {displayReport!.athlete_profile_assumption}
                  </p>
                )}
              </section>

              <section>
                <SectionLabel>{t("overallPattern")}</SectionLabel>
                <p className="mt-2 text-[15px] leading-relaxed text-ink">
                  {displayReport!.overall_pattern}
                </p>
              </section>

              <section
                className="rounded-[var(--round-large)] bg-surface-raised p-5"
                style={{ border: "1px solid var(--frame-accent)" }}
              >
                <Eyebrow>{t("priorityFocus")}</Eyebrow>
                <p className="mt-2 text-[15px] font-medium leading-relaxed text-ink">
                  {displayReport!.priority_focus}
                </p>
              </section>
            </div>
          </div>

          {TAGS_ENABLED &&
            (detailTags.length > 0 || tagsAttempted || LIBRARY_EDITING) && (
              <DetectedTags
                tags={detailTags}
                editable={LIBRARY_EDITING}
                videoId={video.id}
                aiTags={editorAiTags}
                overrides={editorOverrides}
              />
            )}

          <section className="mt-10">
            <h2 className="text-lg font-semibold tracking-tight text-ink">
              {t("keyMoments")}
            </h2>
            <div className="mt-4 flex flex-col gap-4">
              {displayInsights.map((insight) => (
                <InsightCard
                  key={insight.ordinal}
                  insight={insight}
                  feedback={feedbackByInsight[insight.id] ?? null}
                />
              ))}
            </div>
          </section>

          <section
            className="mt-8 rounded-[var(--round-large)] border border-line bg-surface-raised p-5 sm:p-6"
            style={{
              borderLeftWidth: "3px",
              borderLeftColor: "var(--frame-accent)",
            }}
          >
            <p
              className="text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: "var(--frame-accent)" }}
            >
              {t("nextFocus")}
            </p>
            <p className="mt-2 text-base font-medium leading-relaxed text-ink">
              {displayReport!.next_training_focus}
            </p>
          </section>

          {displayReport!.caveats && displayReport!.caveats.length > 0 && (
            <section className="mt-8">
              <SectionLabel>{t("caveats")}</SectionLabel>
              <ul className="mt-2 flex flex-col gap-1.5">
                {displayReport!.caveats.map((caveat, i) => (
                  <li
                    key={i}
                    className="flex gap-2 text-sm leading-relaxed text-secondary"
                  >
                    <span className="text-muted">—</span>
                    <span>{caveat}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            {videoUrl && (
              <div className="overflow-hidden rounded-[var(--round-surface)] border border-line bg-black">
                <video
                  controls
                  preload="metadata"
                  src={videoUrl}
                  className="aspect-video w-full"
                />
              </div>
            )}
          </div>
          <div className="lg:col-span-5">
            <div className="rounded-[var(--round-surface)] border border-dashed border-line p-8 text-center text-sm text-secondary">
              {t("noAnalysis")}
            </div>
          </div>
        </div>
      )}

      <p className="mt-10 border-t border-line pt-4 text-xs leading-relaxed text-muted">
        {t("disclaimer")}
      </p>
    </div>
  );
}
