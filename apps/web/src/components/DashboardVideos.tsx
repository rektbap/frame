"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations, useFormatter } from "next-intl";
import { StatusBadge } from "@/components/StatusBadge";
import { TagFilterMenu } from "@/components/tags/TagFilterMenu";
import { CardTagRow } from "@/components/tags/TagChip";
import { canonicalTag } from "@frame/core/taxonomy/tags";
import type { VideoStatus } from "@frame/core/constants";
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
    <div className="relative h-[84px] w-full overflow-hidden rounded-[10px] border border-line bg-surface-raised sm:h-[88px]">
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
  const t = useTranslations("library");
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
        aria-label={t("removeFilter", { label })}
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
  const t = useTranslations("library");
  // Completed rolls need no button — the whole card links to the report. Only
  // actionable states (start / retry analysis) render a control here.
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
        {row.busy ? t("starting") : t("analyze")}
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
        {row.busy ? t("starting") : t("retryAnalysis")}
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
  const t = useTranslations("library");
  const tStatus = useTranslations("status");
  const tGi = useTranslations("gi");
  const format = useFormatter();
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
          return {
            ...x,
            busy: false,
            errorMessage:
              res.error === "rateLimited"
                ? t("errRateLimited")
                : res.error === "network"
                  ? t("errNetwork")
                  : t("errStartAnalysis"),
          };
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
      setGen((p) => ({
        ...p,
        [id]: {
          busy: false,
          error:
            res.error === "rateLimited"
              ? t("errRateLimited")
              : res.error === "network"
                ? t("errNetwork")
                : t("errGenerateTags"),
        },
      }));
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
  // A full-word query (English or French, with or without accents) that resolves
  // to a canonical tag also matches rolls carrying that tag — so "demi-garde"
  // finds a half_guard roll whatever the interface language.
  const qSlug = q ? (canonicalTag(q)?.slug ?? null) : null;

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
        (t) =>
          t.key.includes(q) ||
          t.label.toLowerCase().includes(q) ||
          (qSlug != null && t.slug === qSlug),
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
    <div className="mt-4">
      {tagsEnabled && (
        <>
          {/* Filters: full-width search, then compact Position/Technique menus —
              no enclosing panel, so the first roll sits higher on phones. */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <label className="flex min-h-[44px] flex-1 items-center gap-2.5 rounded-[var(--round-control)] border border-line bg-surface-sunken px-3.5 sm:max-w-[520px]">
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
                placeholder={t("searchPlaceholder")}
                aria-label={t("searchAria")}
                className="h-full w-full min-w-0 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
              />
            </label>
            <div className="grid grid-cols-2 gap-2.5 sm:flex sm:gap-2.5">
              <TagFilterMenu
                category="position"
                label={t("positions")}
                options={filterOptions.positions}
                selected={selPos}
                onToggle={(s) => toggle(setSelPos, s)}
              />
              <TagFilterMenu
                category="technique"
                label={t("techniques")}
                options={filterOptions.techniques}
                selected={selTech}
                onToggle={(s) => toggle(setSelTech, s)}
              />
            </div>
          </div>

          {(hasFilters || q.length > 0) && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {hasFilters && (
                <span className="text-xs text-muted">{t("filtersLabel")}</span>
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
                  {t("clearFilters")}
                </button>
              )}
            </div>
          )}

          <p className="mt-3 text-xs text-muted" role="status">
            {t("results", { count: visible.length })}
          </p>
        </>
      )}

      {visible.length === 0 ? (
        <div className="mt-4 rounded-[var(--round-surface)] border border-line bg-surface px-6 py-12 text-center">
          <p className="text-sm text-secondary">{t("noMatch")}</p>
          <button
            type="button"
            onClick={() => {
              clearFilters();
              setSearch("");
            }}
            className="frame-focus-ring mt-3 rounded px-1 text-sm"
            style={{ color: "var(--frame-link)" }}
          >
            {t("clearFilters")}
          </button>
        </div>
      ) : (
        <ul className="mt-4 flex flex-col gap-2.5">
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
                {genInfo?.busy ? t("generatingTags") : t("generateTags")}
              </button>
            ) : null;
            // Only states with a real next action get a control row; an analyzed
            // roll is a clean, link-only card.
            const needsAction =
              row.status === "uploaded" ||
              row.status === "failed" ||
              (row.status === "completed" && canBackfill);
            return (
              <li
                key={row.id}
                className="group overflow-hidden rounded-[var(--round-surface)] border border-line bg-surface transition-colors hover:border-line-strong hover:bg-surface-hover"
              >
                {/* The whole card is one link to the roll's detail/report page.
                    No interactive controls live inside the anchor. */}
                <Link
                  href={`/videos/${row.id}`}
                  aria-label={t("cardAria", {
                    title: row.title,
                    status: tStatus(row.status),
                  })}
                  className="frame-focus-ring grid grid-cols-[104px_minmax(0,1fr)] items-start gap-x-3 gap-y-2.5 rounded-[var(--round-surface)] p-3 sm:grid-cols-[132px_minmax(0,1fr)_auto_auto] sm:items-center sm:gap-4 sm:p-3.5"
                >
                  <RollPoster src={row.thumbnailUrl} />

                  <div className="min-w-0">
                    <p className="line-clamp-2 break-words text-[15px] font-semibold leading-snug text-ink sm:text-base">
                      {row.title}
                    </p>
                    <p className="mt-1 text-xs text-secondary sm:text-[13px]">
                      {[
                        format.dateTime(new Date(row.createdAt), {
                          month: "short",
                          day: "numeric",
                        }),
                        row.giType ? tGi(row.giType) : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    <div className="mt-1">
                      <StatusBadge status={row.status} />
                    </div>
                  </div>

                  {/* Desktop: up to 3 ranked tags, right-aligned in their column. */}
                  <div className="hidden sm:flex sm:justify-end">
                    {cardTags.length > 0 && <CardTagRow tags={cardTags} />}
                  </div>

                  {/* Desktop: subtle chevron hinting the card opens the roll. */}
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                    className="hidden shrink-0 text-muted transition-colors group-hover:text-secondary sm:block"
                  >
                    <path
                      d="m9 6 6 6-6 6"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>

                  {/* Mobile: up to 2 tags span the full card width beneath the row. */}
                  {cardTags.length > 0 && (
                    <div className="col-span-2 sm:hidden">
                      <CardTagRow tags={cardTags} />
                    </div>
                  )}
                </Link>

                {/* Per-state actions sit OUTSIDE the anchor (never nested in a
                    link) so the card stays one clean navigation target. */}
                {needsAction && (
                  <div className="flex flex-wrap items-center gap-3 border-t border-line px-3 py-2.5 sm:px-3.5">
                    <ActionButtons row={row} onAnalyze={analyze} />
                    {backfillButton}
                    {row.status === "failed" && row.errorMessage && (
                      <span
                        className="text-xs"
                        style={{ color: "var(--danger)" }}
                      >
                        {row.errorMessage}
                      </span>
                    )}
                    {genInfo?.error && (
                      <span
                        className="text-xs"
                        style={{ color: "var(--danger)" }}
                      >
                        {genInfo.error}
                      </span>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
