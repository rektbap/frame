import type { VideoStatus } from "@frame/core/constants";

const STATUS: Record<VideoStatus, { label: string; color: string }> = {
  uploaded: { label: "Not analyzed", color: "var(--status-uploaded)" },
  processing: { label: "Processing", color: "var(--status-processing)" },
  completed: { label: "Analyzed", color: "var(--status-completed)" },
  failed: { label: "Failed", color: "var(--status-failed)" },
};

// Subtle analysis status for roll cards: a small color dot plus an always-present
// text label, so the state never relies on color alone. Lower visual weight than
// the roll title (the card's hero), while Processing/Failed stay clearly visible.
export function StatusBadge({ status }: { status: VideoStatus }) {
  const s = STATUS[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs font-medium"
      style={{ color: s.color }}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: "currentColor" }}
      />
      {s.label}
    </span>
  );
}
