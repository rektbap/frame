// The Frame logomark — the supplied belt-knot kit asset (used verbatim, never
// redrawn or recolored). `lockup` = knot + wordmark; `mark` = knot only.
export function FrameMark({
  variant = "lockup",
  className = "h-7 w-auto",
}: {
  variant?: "lockup" | "mark";
  className?: string;
}) {
  const src =
    variant === "mark" ? "/brand/frame-mark.svg" : "/brand/frame-lockup-dark.svg";
  // eslint-disable-next-line @next/next/no-img-element -- static brand SVG, no optimization needed
  return <img src={src} alt="Frame" className={className} />;
}
