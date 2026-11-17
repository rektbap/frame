import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ANALYSIS_GOAL_LABELS, type InsightRating } from "@/lib/constants";
import { FrameMark } from "@/components/brand/FrameMark";
import { BeltChip } from "@/components/BeltChip";
import { BracketCorners } from "@/components/BracketCorners";
import { MomentTimeline } from "@/components/MomentTimeline";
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

function Label({ children }: { children: string }) {
  return <p className="text-xs font-medium text-muted">{children}</p>;
}

function FocalCard({ label, children }: { label: string; children: string }) {
  return (
    <section className="rounded-[var(--round-surface)] border border-line bg-surface-sunken p-5">
      <Label>{label}</Label>
      <p className="mt-2 text-[15px] font-medium leading-relaxed text-ink">
        {children}
      </p>
    </section>
  );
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

  const giLabel = video.gi_type
    ? video.gi_type === "no_gi"
      ? "No-gi"
      : "Gi"
    : null;
  const goalLabel =
    ANALYSIS_GOAL_LABELS[video.analysis_goal] ?? video.analysis_goal;

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-6 py-8">
      <Link href="/dashboard" className="inline-flex text-ink">
        <FrameMark />
      </Link>

      <header className="mt-6">
        <h1 className="font-display text-[26px] font-bold leading-tight tracking-tight">
          {video.title}
        </h1>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {video.belt_level && <BeltChip belt={video.belt_level} />}
          {giLabel && (
            <span className="rounded-[var(--round-chip)] border border-line px-2.5 py-1 text-sm text-secondary">
              {giLabel}
            </span>
          )}
          <span className="text-sm text-secondary">{goalLabel}</span>
        </div>
      </header>

      {videoUrl && (
        <div className="relative mt-6 overflow-hidden rounded-[var(--round-surface)] border border-line bg-black">
          <video
            controls
            preload="metadata"
            src={videoUrl}
            className="aspect-video w-full"
          />
          <BracketCorners />
        </div>
      )}

      {report && insights.length > 0 && <MomentTimeline moments={insights} />}

      {!report ? (
        <div className="mt-8 rounded-[var(--round-surface)] border border-dashed border-line p-8 text-center text-sm text-secondary">
          This roll doesn&apos;t have a completed analysis yet.
        </div>
      ) : (
        <div className="mt-8 flex flex-col gap-8">
          <section>
            <Label>Summary</Label>
            <p className="mt-2 text-[15px] leading-relaxed text-ink">
              {report.summary}
            </p>
            {report.athlete_profile_assumption && (
              <p className="mt-2 text-sm italic leading-relaxed text-muted">
                {report.athlete_profile_assumption}
              </p>
            )}
          </section>

          <section>
            <Label>Overall pattern</Label>
            <p className="mt-2 text-[15px] leading-relaxed text-ink">
              {report.overall_pattern}
            </p>
          </section>

          <FocalCard label="Priority focus">{report.priority_focus}</FocalCard>

          <section>
            <h2 className="font-display text-lg font-semibold tracking-tight">
              Key moments
            </h2>
            <div className="mt-3 flex flex-col gap-4">
              {insights.map((insight) => (
                <InsightCard
                  key={insight.ordinal}
                  insight={insight}
                  feedback={feedbackByInsight[insight.id] ?? null}
                />
              ))}
            </div>
          </section>

          <FocalCard label="Next training focus">
            {report.next_training_focus}
          </FocalCard>

          {report.caveats && report.caveats.length > 0 && (
            <section>
              <Label>Caveats</Label>
              <ul className="mt-2 flex flex-col gap-1.5">
                {report.caveats.map((caveat, i) => (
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
        </div>
      )}

      <p className="mt-10 border-t border-line pt-4 text-xs leading-relaxed text-muted">
        Timestamps are approximate and the review depends on camera angle and
        visibility. This is an automated roll review and may be wrong — a
        training aid, not a replacement for your coach.
      </p>
    </div>
  );
}
