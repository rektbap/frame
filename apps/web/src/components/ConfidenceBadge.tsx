export function ConfidenceBadge({
  level,
}: {
  level: "low" | "medium" | "high";
}) {
  return (
    <span
      className="inline-flex items-center rounded-[var(--round-chip)] px-2.5 py-1 text-xs font-medium"
      style={{
        backgroundColor: `color-mix(in srgb, var(--confidence-${level}) 15%, transparent)`,
        color: `var(--confidence-${level})`,
      }}
    >
      {level} confidence
    </span>
  );
}
