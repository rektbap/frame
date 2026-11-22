import { useTranslations } from "next-intl";

const KEY = { low: "confidenceLow", medium: "confidenceMedium", high: "confidenceHigh" } as const;

export function ConfidenceBadge({
  level,
}: {
  level: "low" | "medium" | "high";
}) {
  const t = useTranslations("report");
  return (
    <span
      className="inline-flex items-center rounded-[var(--round-chip)] px-2.5 py-1 text-xs font-medium"
      style={{
        backgroundColor: `color-mix(in srgb, var(--confidence-${level}) 15%, transparent)`,
        color: `var(--confidence-${level})`,
      }}
    >
      {t(KEY[level])}
    </span>
  );
}
