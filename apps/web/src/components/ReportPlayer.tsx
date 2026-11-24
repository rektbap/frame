"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { secondsToTimecode } from "@frame/core/format";

type Moment = { ordinal: number; timestamp: string; seconds: number };

// The video + an interactive round timeline. Markers sit at each key moment;
// tapping a marker (or a moment's timecode elsewhere, via a "frame:seek" event)
// seeks the player. Only the active marker takes the belt accent.
export function ReportPlayer({
  videoUrl,
  moments,
}: {
  videoUrl: string;
  moments: Moment[];
}) {
  const t = useTranslations("report");
  const videoRef = useRef<HTMLVideoElement>(null);
  const [duration, setDuration] = useState(0);
  const [current, setCurrent] = useState(0);
  const [thumbs, setThumbs] = useState<Record<number, string>>({});

  const fallback = Math.max(...moments.map((m) => m.seconds), 1) * 1.12;
  const scale = duration > 0 ? duration : fallback;
  const pct = (s: number) =>
    `${Math.min(Math.max((s / scale) * 100, 0), 100)}%`;

  // The moment the playhead is currently sitting on (for highlighting).
  let activeOrd: number | null = null;
  let bestDist = Infinity;
  for (const m of moments) {
    const d = Math.abs(m.seconds - current);
    if (d < bestDist) {
      bestDist = d;
      activeOrd = m.ordinal;
    }
  }
  if (bestDist > 4) activeOrd = null;

  function seek(seconds: number) {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.max(0, seconds);
    void v.play().catch(() => {});
    v.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  useEffect(() => {
    function onSeek(e: Event) {
      const detail = (e as CustomEvent<number>).detail;
      if (typeof detail === "number") seek(detail);
    }
    window.addEventListener("frame:seek", onSeek as EventListener);
    return () =>
      window.removeEventListener("frame:seek", onSeek as EventListener);
  }, []);

  // Best-effort: grab a freeze-frame for each moment from an off-screen video.
  // If CORS taints the canvas (or anything fails), cells stay frameless.
  useEffect(() => {
    if (moments.length === 0) return;
    let cancelled = false;
    const capture = document.createElement("video");
    capture.crossOrigin = "anonymous";
    capture.muted = true;
    // "metadata" (not "auto"): seeking fetches only the needed frames via range
    // requests, so we never re-download the whole video just for thumbnails.
    capture.preload = "metadata";
    capture.src = videoUrl;
    const canvas = document.createElement("canvas");
    canvas.width = 160;
    canvas.height = 90;

    function once(el: HTMLVideoElement, ev: string): Promise<void> {
      return new Promise((resolve, reject) => {
        const ok = () => {
          el.removeEventListener("error", bad);
          resolve();
        };
        const bad = () => {
          el.removeEventListener(ev, ok);
          reject(new Error(ev));
        };
        el.addEventListener(ev, ok, { once: true });
        el.addEventListener("error", bad, { once: true });
      });
    }

    async function grab() {
      try {
        await once(capture, "loadedmetadata");
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const result: Record<number, string> = {};
        for (const m of moments) {
          if (cancelled) return;
          const dur = capture.duration || m.seconds;
          capture.currentTime = Math.max(0, Math.min(m.seconds, dur - 0.05));
          await once(capture, "seeked");
          if (cancelled) return;
          ctx.drawImage(capture, 0, 0, canvas.width, canvas.height);
          result[m.ordinal] = canvas.toDataURL("image/jpeg", 0.7);
        }
        if (!cancelled) setThumbs(result);
      } catch {
        // Ignore — fall back to frameless cells.
      }
    }
    // Defer to idle so the thumbnail work never competes with the main player's
    // initial load — the roll is interactive first, frames fill in after.
    const start = () => {
      if (!cancelled) grab();
    };
    if (typeof requestIdleCallback === "function") {
      requestIdleCallback(start, { timeout: 2000 });
    } else {
      setTimeout(start, 300);
    }

    return () => {
      cancelled = true;
      capture.src = "";
    };
  }, [videoUrl, moments]);

  return (
    <div>
      <div className="overflow-hidden rounded-[var(--round-surface)] border border-line bg-black">
        <video
          ref={videoRef}
          controls
          preload="metadata"
          src={videoUrl}
          className="aspect-video w-full"
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
        />
      </div>

      {moments.length > 0 && (
        <div className="mt-4">
          <div className="relative h-6">
            <button
              type="button"
              aria-label={t("seekVideo")}
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                seek(((e.clientX - r.left) / r.width) * scale);
              }}
              className="absolute inset-x-0 top-1/2 h-1.5 w-full -translate-y-1/2 rounded-[var(--round-chip)] bg-surface-raised"
            />
            <div
              className="pointer-events-none absolute left-0 top-1/2 h-1.5 -translate-y-1/2 rounded-[var(--round-chip)]"
              style={{ width: pct(current), backgroundColor: "var(--signal)" }}
            />
            {moments.map((m) => {
              const isActive = m.ordinal === activeOrd;
              return (
                <button
                  key={m.ordinal}
                  type="button"
                  aria-label={t("seekToMoment", {
                    n: m.ordinal,
                    time: m.timestamp,
                  })}
                  title={t("momentTitle", { time: m.timestamp, n: m.ordinal })}
                  onClick={() => seek(m.seconds)}
                  className={`frame-focus-ring absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface transition-all hover:scale-125 ${
                    isActive ? "h-4 w-4" : "h-3.5 w-3.5"
                  }`}
                  style={{
                    left: pct(m.seconds),
                    backgroundColor: isActive
                      ? "var(--signal)"
                      : "var(--line-strong)",
                    boxShadow: isActive
                      ? "0 0 0 4px color-mix(in srgb, var(--signal) 28%, transparent)"
                      : undefined,
                  }}
                />
              );
            })}
            <div
              className="pointer-events-none absolute top-1/2 h-4 w-0.5 -translate-x-1/2 -translate-y-1/2"
              style={{ left: pct(current), backgroundColor: "var(--ink)" }}
            />
          </div>
          <div className="mt-1.5 flex justify-between font-mono text-xs tabular-nums text-muted">
            <span>{secondsToTimecode(current)}</span>
            <span>{secondsToTimecode(scale)}</span>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            {moments.map((m) => {
              const isActive = m.ordinal === activeOrd;
              const thumb = thumbs[m.ordinal];
              return (
                <button
                  key={m.ordinal}
                  type="button"
                  aria-label={t("jumpToMoment", {
                    n: m.ordinal,
                    time: m.timestamp,
                  })}
                  onClick={() => seek(m.seconds)}
                  className="frame-focus-ring relative aspect-video overflow-hidden rounded-[var(--round-control)] border bg-black text-left transition-transform hover:-translate-y-0.5"
                  style={{
                    borderColor: isActive ? "var(--signal)" : "var(--line)",
                  }}
                >
                  {thumb && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 bg-cover bg-center opacity-80"
                      style={{ backgroundImage: `url(${thumb})` }}
                    />
                  )}
                  <span className="absolute left-1.5 top-1.5 font-mono text-[10px] tabular-nums text-white/80">
                    {String(m.ordinal).padStart(2, "0")}
                  </span>
                  <span className="absolute bottom-1.5 left-1.5 font-mono text-[11px] font-medium tabular-nums text-white">
                    {m.timestamp}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
