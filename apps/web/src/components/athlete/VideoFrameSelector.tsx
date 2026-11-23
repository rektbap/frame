"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  formatAnchorTime,
  normalizeTap,
  normToOverlay,
} from "@frame/core/athlete/geometry";
import { captureMarkedFrame } from "@/lib/video/anchorFrame";

export type FrameAnchor = { seconds: number; xNorm: number; yNorm: number };

// A scrubbable, paused <video> the user taps to pin themselves. The tap maps to
// normalized INTRINSIC coordinates (letterbox-aware; taps on the black bars are
// ignored) and snaps a ring-marked still. Spatial pointing has no full keyboard
// equivalent by design — the "Describe instead" mode is the accessible path.
export function VideoFrameSelector({
  src,
  anchor,
  disabled,
  onPick,
  onClear,
}: {
  src: string;
  anchor: FrameAnchor | null;
  disabled?: boolean;
  onPick: (anchor: FrameAnchor, frame: Blob | null) => void;
  onClear: () => void;
}) {
  const t = useTranslations("athleteId");
  const videoRef = useRef<HTMLVideoElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState<{ vw: number; vh: number } | null>(null);
  const [rect, setRect] = useState<{ width: number; height: number } | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [failed, setFailed] = useState(false);
  const [capturing, setCapturing] = useState(false);

  // Measure the wrapper so the marker sits on the pixel regardless of letterbox.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () =>
      setRect({ width: el.clientWidth, height: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  function onLoaded() {
    const v = videoRef.current;
    if (!v) return;
    setDims({ vw: v.videoWidth, vh: v.videoHeight });
    const d = Number.isFinite(v.duration) ? v.duration : 0;
    setDuration(d);
    // Skip the usual black first frame.
    v.currentTime = d > 0 ? Math.min(1, d / 2) : 0;
  }

  const onTap = useCallback(
    async (e: React.MouseEvent<HTMLButtonElement>) => {
      const v = videoRef.current;
      const el = wrapRef.current;
      if (disabled || !dims || !el || !v) return;
      const r = el.getBoundingClientRect();
      const point = normalizeTap(
        { width: r.width, height: r.height },
        dims.vw,
        dims.vh,
        e.clientX - r.left,
        e.clientY - r.top,
      );
      if (!point) return; // tap landed on a letterbox bar — not a real pixel
      const next: FrameAnchor = {
        seconds: v.currentTime,
        xNorm: point.x,
        yNorm: point.y,
      };
      setCapturing(true);
      const blob = await Promise.race([
        captureMarkedFrame(v, point),
        new Promise<null>((res) => setTimeout(() => res(null), 4000)),
      ]).catch(() => null);
      setCapturing(false);
      onPick(next, blob);
    },
    [disabled, dims, onPick],
  );

  const marker =
    anchor && rect && dims
      ? normToOverlay({ x: anchor.xNorm, y: anchor.yNorm }, rect, dims.vw, dims.vh)
      : null;

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={wrapRef}
        className="relative aspect-video w-full overflow-hidden rounded-[var(--round-input)] border border-line bg-black"
      >
        <video
          ref={videoRef}
          src={src}
          muted
          playsInline
          preload="auto"
          onLoadedMetadata={onLoaded}
          onError={() => setFailed(true)}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onSeeked={(e) => setCurrentTime(e.currentTarget.currentTime)}
          className="h-full w-full object-contain"
        />
        {!failed && (
          <button
            type="button"
            aria-label={t("tapHint")}
            disabled={disabled}
            onClick={onTap}
            className="absolute inset-0 cursor-crosshair"
            style={{ touchAction: "manipulation" }}
          />
        )}
        {marker && (
          <div
            className="pointer-events-none absolute z-10"
            style={{
              left: marker.left,
              top: marker.top,
              transform: "translate(-50%, -50%)",
            }}
          >
            <span
              className="flex h-8 w-8 items-center justify-center rounded-full"
              style={{
                boxShadow: "0 0 0 2px #fff, 0 0 0 5px rgba(6,10,18,0.6)",
                background: "color-mix(in srgb, var(--frame-accent) 35%, transparent)",
              }}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-white" />
            </span>
            <span
              className="absolute -top-6 left-1/2 -translate-x-1/2 rounded px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide"
              style={{ background: "var(--frame-accent)", color: "var(--frame-on-accent)" }}
            >
              {t("you")}
            </span>
          </div>
        )}
        {!failed && (
          <span className="pointer-events-none absolute bottom-2 right-2 rounded bg-black/70 px-1.5 py-0.5 text-[11px] tabular-nums text-white">
            {formatAnchorTime(currentTime)} / {formatAnchorTime(duration)}
          </span>
        )}
      </div>

      {failed ? (
        <p className="text-xs" style={{ color: "var(--warning)" }}>
          {t("previewFallback")}
        </p>
      ) : (
        <>
          <input
            type="range"
            min={0}
            max={Math.max(duration, 0.1)}
            step={0.1}
            value={Math.min(currentTime, duration || 0)}
            disabled={disabled}
            aria-label={t("subtitle")}
            onChange={(e) => {
              const v = videoRef.current;
              if (v) v.currentTime = Number(e.target.value);
            }}
            className="w-full"
            style={{ accentColor: "var(--frame-accent)" }}
          />
          {anchor ? (
            <div
              className="flex items-center justify-between gap-3 rounded-[var(--round-input)] border px-3 py-2 text-xs"
              style={{
                borderColor: "color-mix(in srgb, var(--frame-accent) 40%, var(--line))",
                background: "color-mix(in srgb, var(--frame-accent) 8%, transparent)",
              }}
            >
              <span className="text-ink">
                ✓ {t("selectedAt", { time: formatAnchorTime(anchor.seconds) })}
              </span>
              <button
                type="button"
                disabled={disabled}
                onClick={onClear}
                className="frame-focus-ring shrink-0 font-semibold underline underline-offset-2"
                style={{ color: "var(--frame-accent)" }}
              >
                {t("change")}
              </button>
            </div>
          ) : (
            <p className="text-xs text-muted">
              {capturing ? "…" : t("tapHint")}
            </p>
          )}
        </>
      )}
    </div>
  );
}
