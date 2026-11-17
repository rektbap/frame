import type { ReactNode } from "react";
import { InsightFeedback } from "@/components/InsightFeedback";
import type { InsightRating } from "@/lib/constants";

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

const CONFIDENCE_STYLES: Record<ReportInsightView["confidence"], string> = {
  high: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  medium: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  low: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
};

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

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
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
        {label}
      </p>
      <p
        className={`mt-0.5 text-sm leading-relaxed ${
          muted
            ? "text-zinc-500 dark:text-zinc-400"
            : "text-zinc-800 dark:text-zinc-200"
        }`}
      >
        {children}
      </p>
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
  return (
    <div className="rounded-lg border border-zinc-200 p-5 dark:border-zinc-800">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm">
          <span className="font-mono font-medium">{insight.timestamp}</span>
          <span className="text-zinc-400">·</span>
          <span className="text-zinc-600 dark:text-zinc-400">
            {cap(insight.position)} → {insight.event}
          </span>
        </div>
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${CONFIDENCE_STYLES[insight.confidence]}`}
        >
          {insight.confidence} confidence
        </span>
      </div>

      <div className="mt-4 flex flex-col gap-3">
        <Field label="What happened">{insight.what_happened}</Field>
        <Field label="Likely cause">{insight.likely_cause}</Field>
        <Field label="Correction">{insight.correction}</Field>
        <Field label="Drill">{insight.drill}</Field>
        {insight.visibility_notes && (
          <Field label="Visibility" muted>
            {insight.visibility_notes}
          </Field>
        )}
      </div>

      <InsightFeedback
        insightId={insight.id}
        initialRating={feedback?.rating ?? null}
        initialComment={feedback?.comment ?? ""}
      />
    </div>
  );
}
