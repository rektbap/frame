"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { StatusBadge } from "@/components/StatusBadge";
import { ANALYSIS_GOAL_LABELS, type VideoStatus } from "@frame/core/constants";
import { getJob, startAnalysis } from "@/lib/jobs/client";
import type { JobRow, VideoRow } from "@frame/core/types";

const POLL_MS = 3000;

type Row = {
  id: string;
  title: string;
  analysisGoal: string;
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

function toRow(v: VideoRow): Row {
  const job = latestJob(v.analysis_jobs);
  const status = (job?.status as VideoStatus) ?? "uploaded";
  return {
    id: v.id,
    title: v.title,
    analysisGoal: v.analysis_goal,
    createdAt: v.created_at,
    status,
    jobId: job?.id ?? null,
    errorMessage: status === "failed" ? (job?.error_message ?? null) : null,
    busy: false,
  };
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function DashboardVideos({ initialVideos }: { initialVideos: VideoRow[] }) {
  const [rows, setRows] = useState<Row[]>(() => initialVideos.map(toRow));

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
    <ul className="mt-8 flex flex-col gap-3">
      {rows.map((row) => (
        <li
          key={row.id}
          className="rounded-[var(--round-surface)] border border-line bg-surface p-4"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="truncate font-medium text-ink">{row.title}</p>
              <p className="mt-1 text-sm text-secondary">
                {ANALYSIS_GOAL_LABELS[row.analysisGoal] ?? row.analysisGoal} ·{" "}
                {formatDate(row.createdAt)}
              </p>
              {row.status === "processing" && (
                <p className="mt-2 text-sm text-muted">
                  Analyzing — this can take a little while.
                </p>
              )}
              {row.status === "failed" && row.errorMessage && (
                <p className="mt-2 text-sm" style={{ color: "var(--danger)" }}>
                  {row.errorMessage}
                </p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <StatusBadge status={row.status} />
              {row.status === "completed" && (
                <Link
                  href={`/videos/${row.id}`}
                  className="text-sm font-medium underline-offset-4 hover:underline"
                  style={{ color: "var(--signal)" }}
                >
                  View report
                </Link>
              )}
              {row.status === "uploaded" && (
                <button
                  type="button"
                  disabled={row.busy}
                  onClick={() => analyze(row.id)}
                  className="rounded-[var(--round-control)] px-3 py-1.5 text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-50"
                  style={{ backgroundColor: "var(--ink)", color: "var(--page)" }}
                >
                  {row.busy ? "Starting…" : "Analyze"}
                </button>
              )}
              {row.status === "failed" && (
                <button
                  type="button"
                  disabled={row.busy}
                  onClick={() => analyze(row.id)}
                  className="rounded-[var(--round-control)] border border-line-strong px-2.5 py-1 text-sm font-medium text-secondary transition-colors hover:text-ink disabled:opacity-50"
                >
                  {row.busy ? "Starting…" : "Retry"}
                </button>
              )}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
