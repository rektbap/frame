"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { StatusBadge } from "@/components/StatusBadge";
import { TagFilterMenu } from "@/components/tags/TagFilterMenu";
import { CardTagRow } from "@/components/tags/TagChip";
import { ANALYSIS_GOAL_LABELS, type VideoStatus } from "@frame/core/constants";
import { cap } from "@frame/core/format";
import { getJob, startAnalysis, generateTags } from "@/lib/jobs/client";
import type {
  JobRow,
  VideoRow,
  EffectiveTagLite,
  TagFilterOption,
} from "@frame/core/types";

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

// Deterministic order for the (few) chips a card shows: tags with a real
// evidence timecode first, then alphabetical by label.
function rankTags(tags: EffectiveTagLite[]): EffectiveTagLite[] {
  return [...tags].sort((a, b) => {
    const e =
      (b.evidence_seconds != null ? 1 : 0) -
      (a.evidence_seconds != null ? 1 : 0);
    if (e) return e;
    return a.label.localeCompare(b.label);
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

function ActiveFilterChip({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-[var(--round-chip)] border px-2.5 py-1 text-xs"
      style={{
        borderColor: "var(--frame-accent)",
        backgroundColor:
          "color-mix(in srgb, var(--frame-accent) 12%, var(--surface))",
        color: "var(--ink)",
      }}
    >
      {label}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${label} filter`}
        className="frame-focus-ring -mr-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full text-muted hover:text-ink"
      >
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M6 6l12 12M18 6L6 18"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </span>
  );
}

// The per-card action (shared by the desktop in-column slot and the mobile
// full-width slot, so there is a single source of truth for the handlers).
function ActionButtons({
  row,
  onAnalyze,
}: {
  row: Row;
  onAnalyze: (id: string) => void;
}) {
  if (row.status === "completed") {
    return (
      <Link
        href={`/videos/${row.id}`}
        className="frame-focus-ring inline-flex min-h-[36px] items-center text-sm font-medium underline-offset-4 hover:underline"
        style={{ color: "var(--frame-link)" }}
      >
        View report
      </Link>
    );
  }
  if (row.status === "uploaded") {
    return (
      <button
        type="button"
        disabled={row.busy}
        onClick={() => onAnalyze(row.id)}
        className="frame-focus-ring min-h-[36px] rounded-[var(--round-control)] px-3 py-1.5 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
        style={{
          backgroundColor: "var(--frame-accent)",
          color: "var(--frame-on-accent)",
        }}
      >
        {row.busy ? "Starting…" : "Analyze"}
      </button>
    );
  }
  if (row.status === "failed") {
    return (
      <button
        type="button"
        disabled={row.busy}
        onClick={() => onAnalyze(row.id)}
        className="frame-focus-ring min-h-[36px] rounded-[var(--round-control)] border border-line-strong px-3 py-1.5 text-sm font-medium text-secondary transition-colors hover:text-ink disabled:opacity-50"
      >
        {row.busy ? "Starting…" : "Retry analysis"}
      </button>
    );
  }
  return null;
}

export function DashboardVideos({
  initialVideos,
  thumbnailUrls,
  tagsEnabled = false,
  tagsByVideo = {},
  filterOptions = { positions: [], techniques: [] },
  initialPositions = [],
  initialTechniques = [],
  backfillable = [],
}: {
  initialVideos: VideoRow[];
  thumbnailUrls: Record<string, string | null>;
  tagsEnabled?: boolean;
  tagsByVideo?: Record<string, EffectiveTagLite[]>;
  filterOptions?: { positions: TagFilterOption[]; techniques: TagFilterOption[] };
  initialPositions?: string[];
  initialTechniques?: string[];
  backfillable?: string[];
}) {
  const [rows, setRows] = useState<Row[]>(() =>
    initialVideos.map((v) => toRow(v, thumbnailUrls[v.id] ?? null)),
  );
  const [search, setSearch] = useState("");
  // Seeded from the URL by the server (via searchParams) so SSR and client match
  // — no restore effect, no hydration mismatch.
  const [selPos, setSelPos] = useState<Set<string>>(
    () => new Set(initialPositions),
  );
  const [selTech, setSelTech] = useState<Set<string>>(
    () => new Set(initialTechniques),
  );
  const [gen, setGen] = useState<
    Record<string, { busy: boolean; error: string | null }>
  >({});
  const router = useRouter();
  const backfillSet = new Set(backfillable);

  // Mirror filters into the URL (shareable + refresh-persistent) WITHOUT a
  // server round-trip — the server reads these same params on a fresh load.
  // Search stays out of the URL (a title fragment is private). This only writes
  // to an external system (history), never React state.
  useEffect(() => {
    if (!tagsEnabled) return;
    const params = new URLSearchParams(window.location.search);
    if (selPos.size) params.set("pos", [...selPos].join(","));
    else params.delete("pos");
    if (selTech.size) params.set("tech", [...selTech].join(","));
    else params.delete("tech");
    const qs = params.toString();
    window.history.replaceState(
      null,
      "",
      qs ? `${window.location.pathname}?${qs}` : window.location.pathname,
    );
  }, [selPos, selTech, tagsEnabled]);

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

  async function doGenerateTags(id: string) {
    setGen((p) => ({ ...p, [id]: { busy: true, error: null } }));
    const res = await generateTags(id);
    if ("error" in res) {
      setGen((p) => ({ ...p, [id]: { busy: false, error: res.error } }));
      return;
    }
    // Success (tags written, or already present) — reload server data so the
    // new tags + updated filters appear and the button drops away.
    setGen((p) => ({ ...p, [id]: { busy: false, error: null } }));
    router.refresh();
  }

  function toggle(setter: typeof setSelPos, slug: string) {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  }

  const hasFilters = selPos.size > 0 || selTech.size > 0;
  const q = search.trim().toLowerCase();

  // key -> label, for rendering active-filter chips.
  const labelByKey = new Map<string, string>();
  for (const o of [...filterOptions.positions, ...filterOptions.techniques]) {
    labelByKey.set(o.key, o.label);
  }

  const visible = rows.filter((row) => {
    const tags = tagsByVideo[row.id] ?? [];
    if (hasFilters) {
      const keys = new Set(tags.map((t) => t.key));
      for (const p of selPos) if (!keys.has(p)) return false;
      for (const t of selTech) if (!keys.has(t)) return false;
    }
    if (q) {
      const inTitle = row.title.toLowerCase().includes(q);
      const inTags = tags.some(
        (t) => t.key.includes(q) || t.label.toLowerCase().includes(q),
      );
      if (!inTitle && !inTags) return false;
    }
    return true;
  });

  function clearFilters() {
    setSelPos(new Set());
    setSelTech(new Set());
  }

  return (
    <div className="mt-6">
      {tagsEnabled && (
        <>
          <div className="flex flex-col gap-3 rounded-[var(--round-surface)] border border-line bg-surface p-3 sm:flex-row sm:items-center">
            <label className="flex min-h-[44px] flex-1 items-center gap-2.5 rounded-[var(--round-control)] border border-line bg-surface-sunken px-3.5">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                className="shrink-0 text-muted"
              >
                <circle
                  cx="11"
                  cy="11"
                  r="7"
                  stroke="currentColor"
                  strokeWidth="1.8"
                />
                <path
                  d="m20 20-3.5-3.5"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search your rolls or tags…"
                aria-label="Search your rolls or tags"
                className="h-full w-full min-w-0 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
              />
            </label>
            <div className="flex gap-2.5">
              <TagFilterMenu
                category="position"
                label="Positions"
                options={filterOptions.positions}
                selected={selPos}
                onToggle={(s) => toggle(setSelPos, s)}
              />
              <TagFilterMenu
                category="technique"
                label="Techniques"
                options={filterOptions.techniques}
                selected={selTech}
                onToggle={(s) => toggle(setSelTech, s)}
              />
            </div>
          </div>

          {(hasFilters || q.length > 0) && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <div className="flex flex-wrap items-center gap-2">
                {hasFilters && (
                  <span className="text-xs text-muted">Filters:</span>
                )}
                {[...selPos].map((key) => (
                  <ActiveFilterChip
                    key={key}
                    label={labelByKey.get(key) ?? key}
                    onRemove={() => toggle(setSelPos, key)}
                  />
                ))}
                {[...selTech].map((key) => (
                  <ActiveFilterChip
                    key={key}
                    label={labelByKey.get(key) ?? key}
                    onRemove={() => toggle(setSelTech, key)}
                  />
                ))}
                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="frame-focus-ring rounded px-1 text-xs"
                    style={{ color: "var(--frame-link)" }}
                  >
                    Clear filters
                  </button>
                )}
              </div>
              <span className="text-xs text-muted">
                {visible.length} matching {visible.length === 1 ? "roll" : "rolls"}
              </span>
            </div>
          )}

          {hasFilters && (
            <p className="mt-2 text-xs text-muted">
              Showing rolls matching all selected tags.
            </p>
          )}
        </>
      )}

      {visible.length === 0 ? (
        <div className="mt-6 rounded-[var(--round-surface)] border border-line bg-surface px-6 py-12 text-center">
          <p className="text-sm text-secondary">No rolls match these filters.</p>
          <button
            type="button"
            onClick={() => {
              clearFilters();
              setSearch("");
            }}
            className="frame-focus-ring mt-3 rounded px-1 text-sm"
            style={{ color: "var(--frame-link)" }}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {visible.map((row) => {
            const cardTags = tagsEnabled
              ? rankTags(tagsByVideo[row.id] ?? [])
              : [];
            const canBackfill = backfillSet.has(row.id);
            const genInfo = gen[row.id];
            const backfillButton = canBackfill ? (
              <button
                type="button"
                disabled={genInfo?.busy}
                onClick={() => doGenerateTags(row.id)}
                className="frame-focus-ring min-h-[36px] rounded-[var(--round-control)] border border-line-strong px-3 py-1.5 text-sm font-medium text-secondary transition-colors hover:text-ink disabled:opacity-50"
              >
                {genInfo?.busy ? "Generating tags…" : "Generate tags"}
              </button>
            ) : null;
            const backfillError = genInfo?.error ? (
              <span className="text-xs" style={{ color: "var(--danger)" }}>
                {genInfo.error}
              </span>
            ) : null;
            return (
              <li
                key={row.id}
                className="rounded-[var(--round-surface)] border border-line bg-surface p-3 sm:p-4"
              >
                <div className="flex gap-3 sm:gap-4">
                  <RollPoster src={row.thumbnailUrl} />

                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p
                          className="line-clamp-2 break-words font-medium text-ink"
                          title={row.title}
                        >
                          {row.title}
                        </p>
                        <p className="mt-0.5 text-sm text-secondary">
                          {metaLine(row)}
                        </p>
                      </div>
                      <div className="shrink-0">
                        <StatusBadge status={row.status} />
                      </div>
                    </div>

                    {/* Desktop: tags sit in the content column. */}
                    {cardTags.length > 0 && (
                      <div className="hidden sm:block">
                        <CardTagRow tags={cardTags} />
                      </div>
                    )}

                    {row.status === "processing" && (
                      <p className="text-sm text-muted">
                        Analyzing — this can take a little while.
                      </p>
                    )}
                    {row.status === "failed" && row.errorMessage && (
                      <p
                        className="text-sm"
                        style={{ color: "var(--danger)" }}
                      >
                        {row.errorMessage}
                      </p>
                    )}

                    {/* Desktop: action in the content column. */}
                    {row.status !== "processing" && (
                      <div className="mt-auto hidden flex-wrap items-center gap-3 pt-1 sm:flex">
                        <ActionButtons row={row} onAnalyze={analyze} />
                        {backfillButton}
                        {backfillError}
                      </div>
                    )}
                  </div>
                </div>

                {/* Mobile: tags span the full card width (so 2 tags + N fit),
                    then the action — matching the mobile preview target. */}
                <div className="sm:hidden">
                  {cardTags.length > 0 && (
                    <div className="mt-3">
                      <CardTagRow tags={cardTags} />
                    </div>
                  )}
                  {row.status !== "processing" && (
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <ActionButtons row={row} onAnalyze={analyze} />
                      {backfillButton}
                      {backfillError}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
