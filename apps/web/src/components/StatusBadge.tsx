import { useTranslations } from "next-intl";
import type { VideoStatus } from "@frame/core/constants";

const STATUS_COLOR: Record<VideoStatus, string> = {
  uploaded: "var(--status-uploaded)",
  processing: "var(--status-processing)",
  completed: "var(--status-completed)",
  failed: "var(--status-failed)",
};

// Subtle analysis status for roll cards: a small color dot plus an always-present
// text label, so the state never relies on color alone. Lower visual weight than
// the roll title (the card's hero), while Processing/Failed stay clearly visible.
export function StatusBadge({ status }: { status: VideoStatus }) {
  const t = useTranslations("status");
  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs font-medium"
      style={{ color: STATUS_COLOR[status] }}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: "currentColor" }}
      />
      {t(status)}
    </span>
  );
}
