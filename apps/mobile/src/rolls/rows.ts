// Pure view-model for the rolls list. Mirrors the web dashboard's row shaping
// (apps/web/src/components/DashboardVideos.tsx) so web and mobile derive status,
// labels and meta the same way — just restyled for React Native.
import {
  ANALYSIS_GOAL_LABELS,
  VIDEO_STATUSES,
  type VideoStatus,
} from "@frame/core/constants";
import { cap } from "@frame/core/format";
import type { JobRow, VideoRow } from "@frame/core/types";

export type RollRow = {
  id: string;
  title: string;
  status: VideoStatus;
  goalLabel: string;
  beltLevel: string | null;
  giType: string | null;
  createdAt: string;
  errorMessage: string | null;
};

// A roll is "in progress" while it's queued or being analyzed — these are the
// statuses the list polls for until they reach a terminal state.
const IN_PROGRESS: ReadonlySet<VideoStatus> = new Set(["uploaded", "processing"]);

export function isInProgress(status: VideoStatus): boolean {
  return IN_PROGRESS.has(status);
}

function isVideoStatus(value: string): value is VideoStatus {
  return (VIDEO_STATUSES as readonly string[]).includes(value);
}

// The latest analysis job drives the roll's status (most recently started wins),
// matching the web. No job yet => the roll is simply "uploaded".
function latestJob(jobs: JobRow[]): JobRow | null {
  if (!jobs || jobs.length === 0) return null;
  return [...jobs].sort(
    (a, b) =>
      new Date(b.started_at).getTime() - new Date(a.started_at).getTime(),
  )[0];
}

export function toRow(video: VideoRow): RollRow {
  const job = latestJob(video.analysis_jobs);
  const raw = job?.status ?? "uploaded";
  const status: VideoStatus = isVideoStatus(raw) ? raw : "uploaded";
  return {
    id: video.id,
    title: video.title,
    status,
    goalLabel: ANALYSIS_GOAL_LABELS[video.analysis_goal] ?? video.analysis_goal,
    beltLevel: video.belt_level,
    giType: video.gi_type,
    createdAt: video.created_at,
    errorMessage: status === "failed" ? (job?.error_message ?? null) : null,
  };
}

export function giLabel(gi: string | null): string | null {
  if (!gi) return null;
  return gi === "no_gi" ? "No-gi" : "Gi";
}

export function beltLabel(belt: string | null): string | null {
  return belt ? `${cap(belt)} belt` : null;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

// The "gi · belt · goal · date" meta line under the title. Nulls drop out so the
// separators stay clean when optional metadata is missing.
export function metaParts(row: RollRow): string[] {
  return [
    giLabel(row.giType),
    beltLabel(row.beltLevel),
    row.goalLabel,
    formatDate(row.createdAt),
  ].filter((part): part is string => Boolean(part));
}
