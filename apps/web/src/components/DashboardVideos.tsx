"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { StatusBadge } from "@/components/StatusBadge";
import { ANALYSIS_GOAL_LABELS, type VideoStatus } from "@frame/core/constants";
import { cap } from "@frame/core/format";
import { getJob, startAnalysis } from "@/lib/jobs/client";
import type { JobRow, VideoRow } from "@frame/core/types";

const POLL_MS = 3000;

type Row = {
  id: string;
  title: string;
  analysisGoal: string;
  beltLevel: string | null;
  giType: string | null;
  thumbnailUrl: string | null;
  createdAt: string;
  status: VideoStatus;
  jobId: string | null;
  errorMessage: string | null;
  busy: boolean;
};

function latestJob(jobs: JobRow[]): JobRow | null {
  if (!jobs || jobs.length === 0) return null;
  return [...jobs].sort(
    (a, b) =>
      new Date(b.started_at).getTime() - new Date(a.started_at).getTime(),
  )[0];
}

function toRow(v: VideoRow, thumbnailUrl: string | null): Row {
  const job = latestJob(v.analysis_jobs);
  const status = (job?.status as VideoStatus) ?? "uploaded";
  return {
    id: v.id,
    title: v.title,
    analysisGoal: v.analysis_goal,
    beltLevel: v.belt_level,
    giType: v.gi_type,
    thumbnailUrl,
    createdAt: v.created_at,
    status,
    jobId: job?.id ?? null,
    errorMessage: status === "failed" ? (job?.error_message ?? null) : null,
    busy: false,
  };
}

function giLabel(gi: string | null): string | null {
  if (!gi) return null;
  return gi === "no_gi" ? "No-gi" : "Gi";
}

function metaLine(row: Row): string {
  return [
    giLabel(row.giType),
    row.beltLevel ? `${cap(row.beltLevel)} belt` : null,
    ANALYSIS_GOAL_LABELS[row.analysisGoal] ?? row.analysisGoal,
    formatDate(row.createdAt),
  ]
    .filter(Boolean)
    .join(" · ");
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

// A roll's poster is a real frame captured in the browser at upload (see
// lib/video/thumbnail). When there isn't one — older rolls, or a codec the
// browser couldn't decode — or the signed URL fails to load, we fall back to
// the honest branded placeholder rather than a fabricated still.
function RollPoster({ src }: { src: string | null }) {
  const [failed, setFailed] = useState(false);
  const showReal = Boolean(src) && !failed;
  return (
    <div className="relative aspect-video w-24 shrink-0 self-start overflow-hidden rounded-[10px] border border-line bg-surface-raised sm:w-[152px]">
      {/* eslint-disable-next-line @next/next/no-img-element -- signed storage URL / static brand SVG */}
      <img
        src={showReal ? (src as string) : "/brand/roll-placeholder.svg"}
        alt=""
        aria-hidden="true"
        onError={() => setFailed(true)}
        className="absolute inset-0 h-full w-full object-cover"
      />
    </div>
  );
}

export function DashboardVideos({
  initialVideos,
  thumbnailUrls,
}: {
  initialVideos: VideoRow[];
  thumbnailUrls: Record<string, string | null>;
}) {
  const [rows, setRows] = useState<Row[]>(() =>
    initialVideos.map((v) => toRow(v, thumbnailUrls[v.id] ?? null)),
  );

  // Poll any processing jobs until they reach a terminal state.
  useEffect(() => {
    const active = rows.filter((r) => r.status === "processing" && r.jobId);
    if (active.length === 0) return;

    let cancelled = false;
    const interval = setInterval(() => {
      active.forEach(async (r) => {
        const res = await getJob(r.jobId as string);
        if (cancelled || !("status" in res) || res.status === "processing") {
          return;
        }
        setRows((prev) =>
          prev.map((x) =>
            x.id === r.id
              ? {
                  ...x,
                  status: res.status as VideoStatus,
                  errorMessage:
                    res.status === "failed" ? res.error_message : null,
                }
              : x,
          ),
        );
      });
    }, POLL_MS);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [rows]);

  async function analyze(id: string) {
    setRows((prev) =>
      prev.map((x) =>
        x.id === id ? { ...x, busy: true, errorMessage: null } : x,
      ),
    );
    const res = await startAnalysis(id);
    setRows((prev) =>
      prev.map((x) => {
        if (x.id !== id) return x;
        if ("error" in res) {
          return { ...x, busy: false, errorMessage: res.error };
        }
        return {
          ...x,
          busy: false,
          status: "processing",
          jobId: res.jobId,
          errorMessage: null,
        };
      }),
    );
  }

  return (
    <ul className="mt-6 flex flex-col gap-3">
      {rows.map((row) => (
        <li
          key={row.id}
          className="rounded-[var(--round-surface)] border border-line bg-surface p-3 sm:p-4"
        >
          <div className="flex gap-3 sm:gap-4">
            <RollPoster src={row.thumbnailUrl} />

            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink">{row.title}</p>
                  <p className="mt-0.5 text-sm text-secondary">
                    {metaLine(row)}
                  </p>
                </div>
                <div className="shrink-0">
                  <StatusBadge status={row.status} />
                </div>
              </div>

              {row.status === "processing" && (
                <p className="text-sm text-muted">
                  Analyzing — this can take a little while.
                </p>
              )}
              {row.status === "failed" && row.errorMessage && (
                <p className="text-sm" style={{ color: "var(--danger)" }}>
                  {row.errorMessage}
                </p>
              )}

              {row.status !== "processing" && (
                <div className="mt-auto flex items-center gap-3 pt-1">
                  {row.status === "completed" && (
                    <Link
                      href={`/videos/${row.id}`}
                      className="frame-focus-ring inline-flex min-h-[36px] items-center text-sm font-medium underline-offset-4 hover:underline"
                      style={{ color: "var(--frame-link)" }}
                    >
                      View report
                    </Link>
                  )}
                  {row.status === "uploaded" && (
                    <button
                      type="button"
                      disabled={row.busy}
                      onClick={() => analyze(row.id)}
                      className="frame-focus-ring min-h-[36px] rounded-[var(--round-control)] px-3 py-1.5 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
                      style={{
                        backgroundColor: "var(--frame-accent)",
                        color: "var(--frame-on-accent)",
                      }}
                    >
                      {row.busy ? "Starting…" : "Analyze"}
                    </button>
                  )}
                  {row.status === "failed" && (
                    <button
                      type="button"
                      disabled={row.busy}
                      onClick={() => analyze(row.id)}
                      className="frame-focus-ring min-h-[36px] rounded-[var(--round-control)] border border-line-strong px-3 py-1.5 text-sm font-medium text-secondary transition-colors hover:text-ink disabled:opacity-50"
                    >
                      {row.busy ? "Starting…" : "Retry analysis"}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
