"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { formatAnchorTime } from "@frame/core/athlete/geometry";
import type { AthleteIdentityMode } from "@frame/core/schema/athleteIdentity";
import { createClient } from "@/lib/supabase/client";
import { saveAthleteIdentity } from "@/lib/videos/athleteIdentity";
import { startAnalysis } from "@/lib/jobs/client";
import {
  AthleteIdentitySection,
  type AthleteIdentityValue,
  identityError,
} from "./AthleteIdentitySection";

// Derived display state for a roll's athlete identity (computed on the server):
//   supported  — personal review, attribution held up
//   uncertain  — personal review, attribution withheld (neutral only)
//   stale      — selection changed since the last analysis; reanalyze to update
//   general    — the uploader chose a neutral/general review
//   legacy     — an analyzed roll with no identity yet; opt-in available
//   pending    — identity set, analysis not finished yet
export type RollIdentityState =
  | "supported"
  | "uncertain"
  | "stale"
  | "general"
  | "legacy"
  | "pending";

export function RollIdentityPanel({
  videoId,
  videoSrc,
  state,
  mode,
  description,
  anchorSeconds,
  anchorXNorm,
  anchorYNorm,
}: {
  videoId: string;
  videoSrc: string | null;
  state: RollIdentityState;
  mode: AthleteIdentityMode | null;
  description: string | null;
  anchorSeconds: number | null;
  anchorXNorm: number | null;
  anchorYNorm: number | null;
}) {
  const t = useTranslations("athleteId");
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reanalyzing, setReanalyzing] = useState(false);
  const [value, setValue] = useState<AthleteIdentityValue>(current());

  function current(): AthleteIdentityValue {
    return {
      mode: mode ?? "frame_anchor",
      anchor:
        anchorSeconds != null && anchorXNorm != null && anchorYNorm != null
          ? { seconds: anchorSeconds, xNorm: anchorXNorm, yNorm: anchorYNorm }
          : null,
      frameBlob: null,
      description: description ?? "",
    };
  }

  function openEditor() {
    setValue(current());
    setError(null);
    setEditing(true);
  }

  async function save() {
    const key = identityError(value);
    if (key) {
      setError(t(key));
      return;
    }
    setError(null);
    setBusy(true);
    try {
      let hasReferenceFrame = false;
      if (value.mode === "frame_anchor" && value.frameBlob) {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const { error: upErr } = await supabase.storage
            .from("rolls")
            .upload(`${user.id}/${videoId}.anchor.webp`, value.frameBlob, {
              contentType: value.frameBlob.type || "image/webp",
              upsert: true,
            });
          hasReferenceFrame = !upErr;
        }
      }
      const res = await saveAthleteIdentity({
        videoId,
        mode: value.mode,
        anchorSeconds: value.anchor?.seconds ?? null,
        anchorXNorm: value.anchor?.xNorm ?? null,
        anchorYNorm: value.anchor?.yNorm ?? null,
        description: value.description.trim() || null,
        hasReferenceFrame,
      });
      if (res.error) {
        setError(t("saveError"));
        return;
      }
      setEditing(false);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function reanalyze() {
    setBusy(true);
    setError(null);
    try {
      const res = await startAnalysis(videoId);
      if ("error" in res) {
        setError(res.error === "rateLimited" ? t("rateLimited") : t("saveError"));
        return;
      }
      setReanalyzing(true);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  // "Analyzing for: …" summary of the current selection.
  const summary =
    mode === "general"
      ? t("generalBadge")
      : mode === "frame_anchor" && anchorSeconds != null
        ? description?.trim()
          ? `${description.trim()} · ${t("selectedAt", { time: formatAnchorTime(anchorSeconds) })}`
          : t("selectedAt", { time: formatAnchorTime(anchorSeconds) })
        : (description?.trim() ?? "");

  if (editing) {
    return (
      <div className="mt-5 flex flex-col gap-3">
        {videoSrc ? (
          <AthleteIdentitySection
            videoSrc={videoSrc}
            value={value}
            onChange={setValue}
            disabled={busy}
          />
        ) : null}
        {error && (
          <p className="text-sm" style={{ color: "var(--danger)" }}>
            {error}
          </p>
        )}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={save}
            disabled={busy}
            className="frame-focus-ring rounded-[var(--round-control)] px-4 py-2 text-sm font-semibold disabled:opacity-50"
            style={{ backgroundColor: "var(--frame-accent)", color: "var(--frame-on-accent)" }}
          >
            {t("save")}
          </button>
          <button
            type="button"
            onClick={() => setEditing(false)}
            disabled={busy}
            className="frame-focus-ring rounded-[var(--round-control)] px-3 py-2 text-sm text-secondary underline-offset-4 hover:underline disabled:opacity-50"
          >
            {t("cancel")}
          </button>
        </div>
      </div>
    );
  }

  const showBanner = state === "stale" || state === "uncertain";

  return (
    <div className="mt-5 flex flex-col gap-3">
      {showBanner && (
        <div
          role="status"
          className="rounded-[var(--round-surface)] border px-4 py-3 text-sm"
          style={{
            borderColor: "color-mix(in srgb, var(--warning) 35%, transparent)",
            backgroundColor: "color-mix(in srgb, var(--warning) 8%, transparent)",
          }}
        >
          <p className="font-semibold text-ink">
            {state === "stale" ? t("staleTitle") : t("identityUncertainTitle")}
          </p>
          <p className="mt-1 leading-relaxed text-secondary">
            {state === "stale" ? t("staleBody") : t("identityUncertainBody")}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={reanalyze}
              disabled={busy || reanalyzing}
              className="frame-focus-ring rounded-[var(--round-control)] px-3 py-1.5 text-sm font-semibold disabled:opacity-50"
              style={{ backgroundColor: "var(--frame-accent)", color: "var(--frame-on-accent)" }}
            >
              {t("reanalyze")}
            </button>
            {videoSrc && (
              <button
                type="button"
                onClick={openEditor}
                disabled={busy}
                className="frame-focus-ring text-sm text-secondary underline underline-offset-4 disabled:opacity-50"
              >
                {t("editing")}
              </button>
            )}
          </div>
          {error && (
            <p className="mt-2 text-sm" style={{ color: "var(--danger)" }}>
              {error}
            </p>
          )}
        </div>
      )}

      {state === "legacy" ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--round-surface)] border border-dashed border-line px-4 py-3 text-sm">
          <span className="text-secondary">{t("legacyPrompt")}</span>
          {videoSrc && (
            <button
              type="button"
              onClick={openEditor}
              disabled={busy}
              className="frame-focus-ring rounded-[var(--round-control)] border border-line px-3 py-1.5 text-sm font-medium text-ink hover:border-line-strong disabled:opacity-50"
            >
              {t("legacyCta")}
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
            {state === "supported" && (
              <span
                className="rounded-[var(--round-chip)] px-2.5 py-1 text-xs font-semibold"
                style={{
                  background: "color-mix(in srgb, var(--frame-accent) 14%, transparent)",
                  color: "var(--frame-accent)",
                }}
              >
                {t("personalReview")}
              </span>
            )}
            <span className="text-muted">{t("analyzingFor")}:</span>
            <span className="truncate text-ink">{summary}</span>
          </div>
          {videoSrc && (
            <button
              type="button"
              onClick={openEditor}
              disabled={busy}
              className="frame-focus-ring shrink-0 text-sm text-secondary underline underline-offset-4 hover:text-ink disabled:opacity-50"
            >
              {t("editing")}
            </button>
          )}
        </div>
      )}

      {reanalyzing && (
        <p className="text-xs text-muted">{t("reanalyzing")}</p>
      )}
    </div>
  );
}
