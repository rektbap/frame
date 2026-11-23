// The MatReplay logomark — the supplied belt-knot kit asset (used verbatim,
// never redrawn or recolored). `lockup` = knot + MatReplay wordmark; `mark` =
// knot only. Component name kept as `FrameMark` (internal identifier) to avoid
// churn across imports; the rendered brand is MatReplay.
export function FrameMark({
  variant = "lockup",
  className = "h-7 w-auto",
}: {
  variant?: "lockup" | "mark";
  className?: string;
}) {
  const src =
    variant === "mark"
      ? "/brand/matreplay/knot-mark.svg"
      : "/brand/matreplay/lockup-dark.svg";
  // eslint-disable-next-line @next/next/no-img-element -- static brand SVG, no optimization needed
  return <img src={src} alt="MatReplay" className={className} />;
}
