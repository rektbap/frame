// Viewfinder corner brackets, overlaid on a relative parent (e.g. the video).
// The framing motif that signals "the key moment". Non-interactive.
const CORNERS = [
  { pos: "left-3 top-3 border-l-2 border-t-2", origin: "top left" },
  { pos: "right-3 top-3 border-r-2 border-t-2", origin: "top right" },
  { pos: "left-3 bottom-3 border-l-2 border-b-2", origin: "bottom left" },
  { pos: "right-3 bottom-3 border-r-2 border-b-2", origin: "bottom right" },
];

export function BracketCorners({
  color = "var(--signal)",
  animate = false,
}: {
  color?: string;
  animate?: boolean;
}) {
  return (
    <>
      {CORNERS.map((c, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={`pointer-events-none absolute h-5 w-5 ${c.pos} ${animate ? "bracket-reveal" : ""}`}
          style={{
            borderColor: color,
            opacity: 0.85,
            transformOrigin: c.origin,
            animationDelay: animate ? `${i * 70}ms` : undefined,
          }}
        />
      ))}
    </>
  );
}
