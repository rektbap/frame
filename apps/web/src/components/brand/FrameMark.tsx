// The Frame logomark: four viewfinder corner brackets (the framing motif) +
// the wordmark. currentColor is inherited, so it sits on any surface.
export function FrameMark({ className }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className ?? ""}`}>
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M4 8.5V5.5A1.5 1.5 0 0 1 5.5 4H8.5" />
        <path d="M15.5 4H18.5A1.5 1.5 0 0 1 20 5.5V8.5" />
        <path d="M20 15.5V18.5A1.5 1.5 0 0 1 18.5 20H15.5" />
        <path d="M8.5 20H5.5A1.5 1.5 0 0 1 4 18.5V15.5" />
      </svg>
      <span className="font-display text-lg font-bold tracking-tight">Frame</span>
    </span>
  );
}
