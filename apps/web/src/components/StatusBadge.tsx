import type { VideoStatus } from "@frame/core/constants";

const STATUS: Record<VideoStatus, { label: string; color: string }> = {
  uploaded: { label: "Uploaded", color: "var(--status-uploaded)" },
  processing: { label: "Processing", color: "var(--status-processing)" },
  completed: { label: "Completed", color: "var(--status-completed)" },
  failed: { label: "Failed", color: "var(--status-failed)" },
};

export function StatusBadge({ status }: { status: VideoStatus }) {
  const s = STATUS[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-[var(--round-chip)] px-2.5 py-0.5 text-xs font-medium"
      style={{
        backgroundColor: `color-mix(in srgb, ${s.color} 14%, transparent)`,
        color: s.color,
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: s.color }}
      />
      {s.label}
    </span>
  );
}
