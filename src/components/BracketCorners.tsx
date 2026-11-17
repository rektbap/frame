// Viewfinder corner brackets, overlaid on a relative parent (e.g. the video).
// The framing motif that signals "the key moment". Non-interactive.
const CORNERS = [
  "left-3 top-3 border-l-2 border-t-2",
  "right-3 top-3 border-r-2 border-t-2",
  "left-3 bottom-3 border-l-2 border-b-2",
  "right-3 bottom-3 border-r-2 border-b-2",
];

export function BracketCorners({ color = "var(--signal)" }: { color?: string }) {
  return (
    <>
      {CORNERS.map((pos, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={`pointer-events-none absolute h-5 w-5 ${pos}`}
          style={{ borderColor: color, opacity: 0.85 }}
        />
      ))}
    </>
  );
}
