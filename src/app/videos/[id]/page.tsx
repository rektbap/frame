import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ANALYSIS_GOAL_LABELS, type InsightRating } from "@/lib/constants";
import {
  InsightCard,
  type InsightFeedbackView,
  type ReportInsightView,
} from "@/components/InsightCard";

type VideoView = {
  id: string;
  title: string;
  storage_path: string;
  analysis_goal: string;
  belt_level: string | null;
  gi_type: string | null;
  starting_position: string | null;
  created_at: string;
};

type ReportView = {
  id: string;
  summary: string;
  athlete_profile_assumption: string | null;
  overall_pattern: string;
  priority_focus: string;
  next_training_focus: string;
  caveats: string[] | null;
  created_at: string;
};

const SIGNED_URL_TTL = 60 * 60; // 1 hour
const SECTION_LABEL = "text-xs font-medium uppercase tracking-wide text-zinc-500";

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default async function VideoReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data: videoData } = await supabase
    .from("videos")
    .select(
      "id, title, storage_path, analysis_goal, belt_level, gi_type, starting_position, created_at",
    )
    .eq("id", id)
    .maybeSingle();
  const video = videoData as VideoView | null;
  if (!video) {
    notFound();
  }

  // Latest report for this video (a retried video can have more than one).
  const { data: reportData } = await supabase
    .from("analysis_reports")
    .select(
      "id, summary, athlete_profile_assumption, overall_pattern, priority_focus, next_training_focus, caveats, created_at",
    )
    .eq("video_id", id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const report = reportData as ReportView | null;

  let insights: ReportInsightView[] = [];
  const feedbackByInsight: Record<string, InsightFeedbackView> = {};
  if (report) {
    const { data: insightData } = await supabase
      .from("report_insights")
      .select(
        "id, ordinal, timestamp, position, event, what_happened, likely_cause, correction, drill, confidence, visibility_notes",
      )
      .eq("report_id", report.id)
      .order("ordinal", { ascending: true });
    insights = (insightData ?? []) as ReportInsightView[];

    if (insights.length > 0) {
      const { data: feedbackData } = await supabase
        .from("insight_feedback")
        .select("insight_id, rating, comment")
        .in(
          "insight_id",
          insights.map((insight) => insight.id),
        );
      const rows = (feedbackData ?? []) as Array<{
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
    }
  }

  const { data: signed } = await supabase.storage
    .from("rolls")
    .createSignedUrl(video.storage_path, SIGNED_URL_TTL);
  const videoUrl = signed?.signedUrl ?? null;

  const meta = [
    ANALYSIS_GOAL_LABELS[video.analysis_goal] ?? video.analysis_goal,
    video.belt_level ? `${cap(video.belt_level)} belt` : null,
    video.gi_type ? (video.gi_type === "no_gi" ? "No-gi" : "Gi") : null,
    video.starting_position ? cap(video.starting_position) : null,
  ].filter(Boolean);

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">
      <Link
        href="/dashboard"
        className="text-sm text-zinc-500 underline-offset-4 hover:underline"
      >
        ← Back to dashboard
      </Link>

      <header className="mt-4">
        <h1 className="text-2xl font-semibold tracking-tight">{video.title}</h1>
        <p className="mt-1 text-sm text-zinc-500">{meta.join(" · ")}</p>
      </header>

      {videoUrl && (
        <video
          controls
          preload="metadata"
          src={videoUrl}
          className="mt-6 aspect-video w-full rounded-lg border border-zinc-200 bg-black dark:border-zinc-800"
        />
      )}

      {!report ? (
        <div className="mt-8 rounded-lg border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500 dark:border-zinc-700">
          This roll doesn&apos;t have a completed analysis yet.
        </div>
      ) : (
        <div className="mt-8 flex flex-col gap-8">
          <section>
            <h2 className={SECTION_LABEL}>Summary</h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
              {report.summary}
            </p>
            {report.athlete_profile_assumption && (
              <p className="mt-2 text-sm italic leading-relaxed text-zinc-500 dark:text-zinc-400">
                {report.athlete_profile_assumption}
              </p>
            )}
          </section>

          <section>
            <h2 className={SECTION_LABEL}>Overall pattern</h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
              {report.overall_pattern}
            </p>
          </section>

          <section className="rounded-lg border border-zinc-200 bg-zinc-50 p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className={SECTION_LABEL}>Priority focus</h2>
            <p className="mt-2 text-sm font-medium leading-relaxed text-zinc-900 dark:text-zinc-100">
              {report.priority_focus}
            </p>
          </section>

          <section>
            <h2 className={SECTION_LABEL}>Key moments</h2>
            <div className="mt-3 flex flex-col gap-4">
              {insights.length > 0 ? (
                insights.map((insight) => (
                  <InsightCard
                    key={insight.ordinal}
                    insight={insight}
                    feedback={feedbackByInsight[insight.id] ?? null}
                  />
                ))
              ) : (
                <p className="text-sm text-zinc-500">
                  No specific moments were identified — see the caveats below.
                </p>
              )}
            </div>
          </section>

          <section className="rounded-lg border border-zinc-200 bg-zinc-50 p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className={SECTION_LABEL}>Next training focus</h2>
            <p className="mt-2 text-sm font-medium leading-relaxed text-zinc-900 dark:text-zinc-100">
              {report.next_training_focus}
            </p>
          </section>

          {report.caveats && report.caveats.length > 0 && (
            <section>
              <h2 className={SECTION_LABEL}>Caveats</h2>
              <ul className="mt-2 flex flex-col gap-1.5">
                {report.caveats.map((caveat, i) => (
                  <li
                    key={i}
                    className="flex gap-2 text-sm text-zinc-600 dark:text-zinc-400"
                  >
                    <span className="text-zinc-400">•</span>
                    <span>{caveat}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      <p className="mt-10 border-t border-zinc-200 pt-4 text-xs leading-relaxed text-zinc-400 dark:border-zinc-800">
        Timestamps are approximate and the review depends on camera angle and
        visibility. This is an automated roll review and may be wrong — a
        training aid, not a replacement for your coach.
      </p>
    </div>
  );
}
