import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getTranslations, getLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { DashboardVideos } from "@/components/DashboardVideos";
import { DeletedRollToast } from "@/components/DeletedRollToast";
import { failIfStale, STALE_JOB_MESSAGE } from "@/lib/jobs/stale";
import { TAGS_ENABLED, LIBRARY_EDITING } from "@/lib/flags";
import {
  effectiveTagsFor,
  type RawOverride,
} from "@/lib/videos/effectiveTags";
import type {
  VideoRow,
  RollTagLite,
  EffectiveTagLite,
  TagFilterOption,
} from "@frame/core/types";

const BELT_STRIPE =
  "linear-gradient(90deg,#222b34 0 28%,var(--frame-logo-red) 28% 89%,#f6f3ee 89%)";

const ACCENT_CTA =
  "frame-focus-ring inline-flex w-fit items-center rounded-[var(--round-control)] px-4 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const t = await getTranslations("library");
  const locale = await getLocale();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data, error } = await supabase
    .from("videos")
    .select(
      "id, title, analysis_goal, belt_level, gi_type, thumbnail_path, created_at, analysis_jobs(id, status, started_at, error_message)",
    )
    .order("created_at", { ascending: false });

  const videos = (data ?? []) as unknown as VideoRow[];

  // Self-heal any job whose Vercel function was killed mid-run (still
  // "processing" long past the 60s ceiling) so the first paint shows retry
  // rather than a spinner that never resolves. Only touches genuinely stale rows.
  for (const v of videos) {
    const latest = [...v.analysis_jobs].sort(
      (a, b) =>
        new Date(b.started_at).getTime() - new Date(a.started_at).getTime(),
    )[0];
    if (latest && (await failIfStale(supabase, latest))) {
      latest.status = "failed";
      latest.error_message = STALE_JOB_MESSAGE;
    }
  }

  // Fetch the independent per-roll data concurrently — thumbnail signed URLs,
  // library tags, tag overrides, and v1 backfill candidates — instead of running
  // these round-trips one after another.
  const withThumbs = videos.filter((v) => v.thumbnail_path);
  const [thumbRes, tagRes, ovRes, v1Res] = await Promise.all([
    withThumbs.length > 0
      ? supabase.storage
          .from("rolls")
          .createSignedUrls(
            withThumbs.map((v) => v.thumbnail_path as string),
            60 * 60, // 1 hour
          )
      : Promise.resolve({ data: null }),
    TAGS_ENABLED && videos.length > 0
      ? supabase
          .from("roll_tags")
          .select("video_id, category, slug, confidence, evidence_seconds")
          .in("confidence", ["high", "medium"])
      : Promise.resolve({ data: null }),
    TAGS_ENABLED && LIBRARY_EDITING && videos.length > 0
      ? supabase
          .from("user_tag_overrides")
          .select(
            "video_id, category, action, normalized_key, slug, label, is_custom",
          )
      : Promise.resolve({ data: null }),
    TAGS_ENABLED && videos.length > 0
      ? supabase
          .from("analysis_jobs")
          .select("video_id")
          .eq("status", "completed")
          .eq("prompt_version", "v1")
      : Promise.resolve({ data: null }),
  ]);

  // Sign the private thumbnail objects so the dashboard can render real frames.
  // Older rolls (and undecodable uploads) have no thumbnail and fall back to the
  // branded placeholder. Map each video id to its signed URL (or null).
  const thumbUrls: Record<string, string | null> = {};
  if (thumbRes.data) {
    const urlByPath = new Map(
      thumbRes.data
        .filter((s) => !s.error && s.signedUrl)
        .map((s) => [s.path as string, s.signedUrl]),
    );
    for (const v of withThumbs) {
      thumbUrls[v.id] = urlByPath.get(v.thumbnail_path as string) ?? null;
    }
  }

  // Library tags (only when enabled). One RLS-scoped query — never fetches full
  // reports. Group per video for the card chips, and build the filter menus with
  // a per-slug count of how many of the user's rolls contain it. Only reliable
  // (high/medium) tags reach the UI.
  // Effective library tags per roll = reliable AI tags with the owner's edits
  // (hide/add) applied when editing is enabled. Filter menus are built from the
  // effective set, so hidden tags never appear and user-added tags do.
  const tagsByVideo: Record<string, EffectiveTagLite[]> = {};
  const filterOptions: {
    positions: TagFilterOption[];
    techniques: TagFilterOption[];
  } = { positions: [], techniques: [] };
  if (TAGS_ENABLED && videos.length > 0) {
    const tagRows = tagRes.data as RollTagLite[] | null;
    const aiByVideo: Record<string, RollTagLite[]> = {};
    for (const t of (tagRows ?? []) as RollTagLite[]) {
      (aiByVideo[t.video_id] ??= []).push(t);
    }

    const ovByVideo: Record<string, RawOverride[]> = {};
    if (LIBRARY_EDITING) {
      const ovRows = ovRes.data as (RawOverride & { video_id: string })[] | null;
      for (const o of (ovRows ?? []) as (RawOverride & { video_id: string })[]) {
        (ovByVideo[o.video_id] ??= []).push(o);
      }
    }

    const counts = (): Map<string, { label: string; vids: Set<string> }> =>
      new Map();
    const posVids = counts();
    const techVids = counts();
    for (const v of videos) {
      const eff = effectiveTagsFor(
        aiByVideo[v.id] ?? [],
        ovByVideo[v.id] ?? [],
        locale as "en" | "fr",
      );
      if (eff.length > 0) tagsByVideo[v.id] = eff;
      for (const t of eff) {
        const m = t.category === "position" ? posVids : techVids;
        const entry = m.get(t.key) ?? { label: t.label, vids: new Set<string>() };
        entry.vids.add(v.id);
        m.set(t.key, entry);
      }
    }
    const toOptions = (
      m: Map<string, { label: string; vids: Set<string> }>,
    ): TagFilterOption[] =>
      [...m.entries()]
        .map(([key, { label, vids }]) => ({ key, label, count: vids.size }))
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
    filterOptions.positions = toOptions(posVids);
    filterOptions.techniques = toOptions(techVids);
  }

  // Existing completed rolls analyzed before tagging (prompt v1) with no tags
  // yet → offer a one-click backfill ("Generate tags").
  let backfillable: string[] = [];
  if (TAGS_ENABLED && videos.length > 0) {
    const v1jobs = v1Res.data as Array<{ video_id: string }> | null;
    const v1 = new Set((v1jobs ?? []).map((j) => j.video_id as string));
    backfillable = videos
      .filter((v) => v1.has(v.id) && (tagsByVideo[v.id]?.length ?? 0) === 0)
      .map((v) => v.id);
  }

  // Seed the client's filters from the URL (shareable links / refresh), keeping
  // only slugs the user actually has.
  const sp = await searchParams;
  const parseParam = (v: string | string[] | undefined): string[] =>
    (Array.isArray(v) ? v.join(",") : (v ?? "")).split(",").filter(Boolean);
  const posKeys = new Set(filterOptions.positions.map((o) => o.key));
  const techKeys = new Set(filterOptions.techniques.map((o) => o.key));
  const initialPositions = parseParam(sp.pos).filter((s) => posKeys.has(s));
  const initialTechniques = parseParam(sp.tech).filter((s) => techKeys.has(s));

  return (
    <div className="mx-auto w-full max-w-[1240px] px-6 py-8 sm:px-8">
      <DeletedRollToast show={sp.deleted === "1"} />
      {/* Intro band — compact on phones: eyebrow hidden, heading and Upload on
          one row, so the first roll sits far higher than before. */}
      <header className="pb-5">
        <p className="hidden items-center gap-2.5 text-[11px] font-extrabold uppercase tracking-[0.2em] text-muted sm:flex">
          <span
            aria-hidden="true"
            className="h-1.5 w-[22px] shrink-0 rounded-[1px]"
            style={{ background: BELT_STRIPE }}
          />
          {TAGS_ENABLED ? t("eyebrowTags") : t("eyebrow")}
        </p>
        <div className="flex items-center justify-between gap-4 sm:mt-2.5">
          <h1 className="text-[28px] font-bold leading-tight tracking-tight text-ink sm:text-[32px] lg:text-[36px]">
            {t("heading")}
          </h1>
          <Link
            href="/upload"
            className={`${ACCENT_CTA} gap-1.5`}
            style={{
              backgroundColor: "var(--frame-accent)",
              color: "var(--frame-on-accent)",
            }}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="-ml-0.5 shrink-0"
            >
              <path
                d="M12 5v14M5 12h14"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            <span className="sm:hidden">{t("uploadShort")}</span>
            <span className="hidden sm:inline">{t("uploadLong")}</span>
          </Link>
        </div>
        <p className="mt-1.5 max-w-md text-sm text-secondary">
          {TAGS_ENABLED ? t("subtitleTags") : t("subtitleDefault")}
        </p>
      </header>

      {error && (
        <p
          className="mt-8 rounded-[var(--round-control)] border px-4 py-3 text-sm"
          style={{
            borderColor: "color-mix(in srgb, var(--danger) 30%, transparent)",
            backgroundColor: "color-mix(in srgb, var(--danger) 8%, transparent)",
            color: "var(--danger)",
          }}
        >
          {t("loadError", { message: error.message })}
        </p>
      )}

      {!error && videos.length === 0 && (
        <div className="mt-8 overflow-hidden rounded-[var(--round-large)] border border-line bg-surface sm:grid sm:grid-cols-[1.1fr_0.9fr]">
          <div className="flex flex-col justify-center p-8 sm:p-10">
            <h2 className="text-xl font-bold tracking-tight text-ink">
              {t("emptyTitle")}
            </h2>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-secondary">
              {t("emptyBody")}
            </p>
            <Link
              href="/upload"
              className={`${ACCENT_CTA} mt-6`}
              style={{
                backgroundColor: "var(--frame-accent)",
                color: "var(--frame-on-accent)",
              }}
            >
              {t("emptyCta")}
            </Link>
          </div>
          {/* Editorial accent — brand imagery, not a user upload */}
          <div className="relative hidden min-h-[220px] sm:block">
            <Image
              src="/brand/grip-detail.webp"
              alt=""
              fill
              sizes="(max-width: 1240px) 40vw, 480px"
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(90deg,var(--frame-surface) 0%,color-mix(in srgb,var(--frame-surface) 20%,transparent) 55%,transparent 100%)",
              }}
            />
          </div>
        </div>
      )}

      {!error && videos.length > 0 && (
        <DashboardVideos
          initialVideos={videos}
          thumbnailUrls={thumbUrls}
          tagsEnabled={TAGS_ENABLED}
          tagsByVideo={tagsByVideo}
          filterOptions={filterOptions}
          initialPositions={initialPositions}
          initialTechniques={initialTechniques}
          backfillable={backfillable}
        />
      )}
    </div>
  );
}
