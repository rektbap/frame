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
  // Athlete identification (null on pre-feature + general reports).
  perspective?: "user" | "opponent" | "neutral" | null;
  attribution_status?: "supported" | "uncertain" | "unavailable" | null;
};

// Whose action a moment is. A supported "user" claim is accented ("You"); an
// opponent/neutral/unsupported moment is a muted neutral observation.
function PerspectiveBadge({
  perspective,
  status,
  youLabel,
  neutralLabel,
}: {
  perspective: "user" | "opponent" | "neutral";
  status: "supported" | "uncertain" | "unavailable" | null;
  youLabel: string;
  neutralLabel: string;
}) {
  const isYou = perspective === "user" && status === "supported";
  return (
    <span
      className="rounded-[var(--round-chip)] border px-2 py-0.5 text-[11px] font-medium"
      style={
        isYou
          ? {
              borderColor: "color-mix(in srgb, var(--frame-accent) 50%, transparent)",
              color: "var(--frame-accent)",
              background: "color-mix(in srgb, var(--frame-accent) 10%, transparent)",
            }
          : { borderColor: "var(--line)", color: "var(--muted)" }
      }
    >
      {isYou ? youLabel : neutralLabel}
    </span>
  );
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
  const tId = useTranslations("athleteId");
  // A user-perspective moment the model couldn't reliably attribute: keep the
  // neutral event description, but withhold the personal diagnosis/correction/
  // drill so the "neutral" badge isn't contradicted by second-person coaching.
  const withheld =
    insight.perspective === "user" &&
    insight.attribution_status != null &&
    insight.attribution_status !== "supported";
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
        <div className="flex items-center gap-2">
          {insight.perspective != null && (
            <PerspectiveBadge
              perspective={insight.perspective}
              status={insight.attribution_status ?? null}
              youLabel={tId("perspectiveYou")}
              neutralLabel={tId("perspectiveNeutral")}
            />
          )}
          <ConfidenceBadge level={insight.confidence} />
        </div>
      </div>

      <dl className="mt-4 grid gap-3">
        <Field label={t("whatHappened")}>{insight.what_happened}</Field>
        {withheld ? (
          <p
            className="rounded-[var(--round-control)] border px-3 py-2 text-xs leading-relaxed text-muted"
            style={{ borderColor: "var(--line)" }}
          >
            {tId("insightWithheld")}
          </p>
        ) : (
          <>
            <Field label={t("likelyCause")}>{insight.likely_cause}</Field>
            <Field label={t("correction")}>{insight.correction}</Field>
            <Field label={t("drill")}>{insight.drill}</Field>
          </>
        )}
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
