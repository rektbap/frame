"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import type { AthleteIdentityMode } from "@frame/core/schema/athleteIdentity";
import { DESCRIPTION_MIN } from "@frame/core/schema/athleteIdentity";
import { VideoFrameSelector, type FrameAnchor } from "./VideoFrameSelector";

// The uploader's identity selection, held in the upload form and (Phase 4) the
// roll-page editor. `frameBlob` is the ring-marked still captured on tap; it is
// uploaded to the private rolls bucket before analysis.
export type AthleteIdentityValue = {
  mode: AthleteIdentityMode;
  anchor: FrameAnchor | null;
  frameBlob: Blob | null;
  description: string;
};

export const EMPTY_IDENTITY: AthleteIdentityValue = {
  mode: "frame_anchor",
  anchor: null,
  frameBlob: null,
  description: "",
};

// Client-side gate before Continue → returns an i18n key under "athleteId", or
// null when the selection is complete. The server re-validates (athleteIdentitySchema).
export function identityError(v: AthleteIdentityValue): string | null {
  if (v.mode === "frame_anchor" && !v.anchor) return "selectionRequired";
  if (v.mode === "description" && v.description.trim().length < DESCRIPTION_MIN) {
    return "descriptionRequired";
  }
  return null;
}

const MODES: AthleteIdentityMode[] = ["frame_anchor", "description", "general"];
const MODE_LABEL: Record<AthleteIdentityMode, string> = {
  frame_anchor: "selectInVideo",
  description: "describeInstead",
  general: "generalAnalysis",
};

export function AthleteIdentitySection({
  file,
  videoSrc,
  value,
  onChange,
  disabled,
}: {
  // Upload flow passes a local File; the roll-page editor passes a signed URL.
  file?: File | null;
  videoSrc?: string | null;
  value: AthleteIdentityValue;
  onChange: (v: AthleteIdentityValue) => void;
  disabled?: boolean;
}) {
  const t = useTranslations("athleteId");
  const [objUrl, setObjUrl] = useState<string | null>(null);

  // Object URL for a local file; same-origin so canvas capture never taints.
  // Create + revoke in ONE effect so the pair stays balanced under React
  // StrictMode's mount/remount check (a useMemo would leave a revoked URL on the
  // video element). The created URL must drive render, hence the setState here.
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- object-URL lifecycle must be effect-scoped; see comment above
    setObjUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const src = file ? objUrl : videoSrc ?? null;

  const set = (patch: Partial<AthleteIdentityValue>) =>
    onChange({ ...value, ...patch });

  return (
    <section className="flex flex-col gap-4 rounded-[var(--round-surface)] border border-line bg-surface p-4 sm:p-5">
      <div>
        <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-muted">
          {t("sectionLabel")}
        </p>
        <h2 className="mt-1 text-lg font-semibold tracking-tight text-ink">
          {t("title")}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-secondary">
          {t("subtitle")}
        </p>
      </div>

      <div
        role="radiogroup"
        aria-label={t("title")}
        className="grid grid-cols-1 gap-2 sm:grid-cols-3"
      >
        {MODES.map((m) => {
          const on = value.mode === m;
          return (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={disabled}
              onClick={() => set({ mode: m })}
              className={`frame-focus-ring min-h-[44px] rounded-[var(--round-input)] border px-3 py-2 text-sm transition-colors ${
                on ? "text-ink" : "border-line text-secondary hover:border-line-strong"
              }`}
              style={
                on
                  ? {
                      borderColor: "var(--frame-accent)",
                      background: "color-mix(in srgb, var(--frame-accent) 12%, transparent)",
                    }
                  : undefined
              }
            >
              {t(MODE_LABEL[m])}
            </button>
          );
        })}
      </div>

      {value.mode === "frame_anchor" && (
        <div className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
          {src && (
            <VideoFrameSelector
              src={src}
              anchor={value.anchor}
              disabled={disabled}
              onPick={(anchor, frameBlob) => set({ anchor, frameBlob })}
              onClear={() => set({ anchor: null, frameBlob: null })}
            />
          )}
          <div className="flex flex-col gap-3">
            <DescriptionField
              label={t("optionalCue")}
              optionalSuffix={t("optionalSuffix")}
              placeholder={t("example")}
              value={value.description}
              disabled={disabled}
              onChange={(description) => set({ description })}
            />
            <p className="text-xs leading-relaxed text-muted">{t("tapHint")}</p>
            <p className="text-xs leading-relaxed text-muted">{t("oneRoundTip")}</p>
          </div>
        </div>
      )}

      {value.mode === "description" && (
        <DescriptionField
          label={t("describePrompt")}
          placeholder={t("example")}
          value={value.description}
          disabled={disabled}
          onChange={(description) => set({ description })}
        />
      )}

      {value.mode === "general" && (
        <p className="rounded-[var(--round-input)] border border-line bg-surface-sunken px-3 py-2.5 text-xs leading-relaxed text-secondary">
          {t("generalHelp")}
        </p>
      )}

      <p className="text-[11px] text-muted">{t("notVerified")}</p>
    </section>
  );
}

function DescriptionField({
  label,
  optionalSuffix,
  placeholder,
  value,
  onChange,
  disabled,
}: {
  label: string;
  optionalSuffix?: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-medium text-ink">
        {label}
        {optionalSuffix ? (
          <span className="ml-1 font-normal text-muted">{optionalSuffix}</span>
        ) : null}
      </label>
      <textarea
        value={value}
        maxLength={200}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="frame-focus-ring min-h-[72px] resize-y rounded-[var(--round-input)] border border-line bg-surface px-3 py-2.5 text-sm text-ink outline-none transition-colors focus:border-line-strong"
      />
    </div>
  );
}
