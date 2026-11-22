import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { InsightFeedback } from "@/components/InsightFeedback";
import { ConfidenceBadge } from "@/components/ConfidenceBadge";
import { SeekTimecode } from "@/components/SeekTimecode";
import { cap, timecodeToSeconds } from "@frame/core/format";
import type { InsightRating } from "@frame/core/constants";

export type InsightFeedbackView = {
  rating: InsightRating;
  comment: string | null;
};

export type ReportInsightView = {
  id: string;
  ordinal: number;
  timestamp: string;
  position: string;
  event: string;
  what_happened: string;
  likely_cause: string;
  correction: string;
  drill: string;
  confidence: "low" | "medium" | "high";
  visibility_notes: string | null;
};

function Field({
  label,
  children,
  muted,
}: {
  label: string;
  children: ReactNode;
  muted?: boolean;
}) {
  return (
    <div>
      <dt className="text-xs font-medium text-muted">{label}</dt>
      <dd
        className={`mt-0.5 text-sm leading-relaxed ${
          muted ? "text-muted" : "text-ink"
        }`}
      >
        {children}
      </dd>
    </div>
  );
}

export function InsightCard({
  insight,
  feedback,
}: {
  insight: ReportInsightView;
  feedback: InsightFeedbackView | null;
}) {
  const t = useTranslations("report");
  return (
    <article className="rounded-[var(--round-surface)] border border-line bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-3">
          <span className="font-mono text-xs text-muted">
            {String(insight.ordinal).padStart(2, "0")}
          </span>
          <SeekTimecode seconds={timecodeToSeconds(insight.timestamp)}>
            {insight.timestamp}
          </SeekTimecode>
          <span className="text-sm text-secondary">
            {cap(insight.position)} → {insight.event}
          </span>
        </div>
        <ConfidenceBadge level={insight.confidence} />
      </div>

      <dl className="mt-4 grid gap-3">
        <Field label={t("whatHappened")}>{insight.what_happened}</Field>
        <Field label={t("likelyCause")}>{insight.likely_cause}</Field>
        <Field label={t("correction")}>{insight.correction}</Field>
        <Field label={t("drill")}>{insight.drill}</Field>
        {insight.visibility_notes && (
          <Field label={t("visibility")} muted>
            {insight.visibility_notes}
          </Field>
        )}
      </dl>

      <InsightFeedback
        insightId={insight.id}
        initialRating={feedback?.rating ?? null}
        initialComment={feedback?.comment ?? ""}
      />
    </article>
  );
}
