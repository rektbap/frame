import type { CSSProperties } from "react";

const NEUTRALS = [
  "page",
  "surface",
  "surface-sunken",
  "ink",
  "secondary",
  "muted",
  "line",
  "line-strong",
];
const CONFIDENCE = ["high", "medium", "low"] as const;
const STATUS = ["uploaded", "processing", "completed", "failed"] as const;
const BELTS = ["white", "blue", "purple", "brown", "black"] as const;

function Swatch({ token, label }: { token: string; label: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div
        className="h-14 w-full rounded-[var(--round-control)] border border-line"
        style={{ backgroundColor: `var(--${token})` }}
      />
      <span className="text-xs text-secondary">{label}</span>
    </div>
  );
}

function Dot({ color }: { color: string }) {
  return (
    <span
      className="inline-block h-2.5 w-2.5 rounded-full border border-line-strong"
      style={{ backgroundColor: color }}
    />
  );
}

function SectionLabel({ children }: { children: string }) {
  return (
    <h2 className="font-display text-lg font-semibold tracking-tight">
      {children}
    </h2>
  );
}

export default function StyleGuidePage() {
  const chipBase =
    "inline-flex items-center gap-2 rounded-[var(--round-chip)] border border-line px-3 py-1 text-sm";

  return (
    <div className="mx-auto w-full max-w-4xl flex-1 px-6 py-12">
      <header className="mb-12">
        <p className="font-display text-3xl font-bold tracking-tight">Frame</p>
        <p className="mt-1 text-sm text-secondary">
          Design system — the review room. Renders in your current light/dark
          theme.
        </p>
      </header>

      <div className="flex flex-col gap-14">
        {/* Neutrals */}
        <section className="flex flex-col gap-4">
          <SectionLabel>Neutrals</SectionLabel>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {NEUTRALS.map((t) => (
              <Swatch key={t} token={t} label={`--${t}`} />
            ))}
          </div>
        </section>

        {/* Meaning colors */}
        <section className="flex flex-col gap-4">
          <SectionLabel>Signal, confidence &amp; status</SectionLabel>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Swatch token="signal" label="--signal" />
            {CONFIDENCE.map((c) => (
              <Swatch
                key={c}
                token={`confidence-${c}`}
                label={`confidence ${c}`}
              />
            ))}
            {STATUS.map((s) => (
              <Swatch key={s} token={`status-${s}`} label={`status ${s}`} />
            ))}
          </div>
        </section>

        {/* Belt ranks */}
        <section className="flex flex-col gap-4">
          <SectionLabel>Belt ranks</SectionLabel>
          <div className="flex flex-wrap gap-3">
            {BELTS.map((belt) => (
              <span key={belt} className={chipBase}>
                <Dot color={`var(--belt-${belt})`} />
                {belt} belt
              </span>
            ))}
          </div>
        </section>

        {/* Typography */}
        <section className="flex flex-col gap-5">
          <SectionLabel>Typography</SectionLabel>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted">Archivo — display</span>
            <p className="font-display text-4xl font-bold tracking-tight">
              Find your leaks
            </p>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted">IBM Plex Sans — body</span>
            <p className="max-w-prose text-[15px] leading-relaxed text-secondary">
              The bottom athlete struggled to keep inside position as the passer
              collapsed the frames and flattened the shoulders. Work early guard
              retention before the chest-to-chest pin consolidates.
            </p>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted">
              IBM Plex Mono — timecodes only
            </span>
            <p className="font-mono text-xl font-medium">00:40 · 03:20 · 05:15</p>
          </div>
        </section>

        {/* Components */}
        <section className="flex flex-col gap-5">
          <SectionLabel>Components</SectionLabel>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="rounded-[var(--round-control)] px-4 py-2 text-sm font-medium"
              style={{
                backgroundColor: "var(--ink)",
                color: "var(--page)",
              }}
            >
              Upload a roll
            </button>
            <button
              type="button"
              className="rounded-[var(--round-control)] border border-line-strong px-4 py-2 text-sm font-medium text-ink"
            >
              Retry
            </button>
            <a
              href="#"
              className="text-sm font-medium underline-offset-4 hover:underline"
              style={{ color: "var(--signal)" }}
            >
              View report
            </a>
          </div>

          {/* Status + confidence chips */}
          <div className="flex flex-wrap gap-3">
            {STATUS.map((s) => (
              <span key={s} className={chipBase}>
                <Dot color={`var(--status-${s})`} />
                {s}
              </span>
            ))}
            {CONFIDENCE.map((c) => (
              <span
                key={c}
                className="inline-flex items-center rounded-[var(--round-chip)] px-2.5 py-1 text-xs font-medium"
                style={
                  {
                    backgroundColor: `color-mix(in srgb, var(--confidence-${c}) 15%, transparent)`,
                    color: `var(--confidence-${c})`,
                  } as CSSProperties
                }
              >
                {c} confidence
              </span>
            ))}
          </div>

          {/* Insight card sample */}
          <article className="rounded-[var(--round-surface)] border border-line bg-surface p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-sm">
                <span className="font-mono text-base font-medium">00:40</span>
                <span className="text-secondary">standing → sweep</span>
              </div>
              <span
                className="rounded-[var(--round-chip)] px-2.5 py-1 text-xs font-medium"
                style={{
                  backgroundColor:
                    "color-mix(in srgb, var(--confidence-high) 15%, transparent)",
                  color: "var(--confidence-high)",
                }}
              >
                high confidence
              </span>
            </div>
            <p className="mt-3 text-[15px] leading-relaxed">
              The guard pull landed but the passer immediately closed the
              distance before frames were set.
            </p>

            {/* Round timeline */}
            <div className="mt-5">
              <div className="relative h-1.5 w-full rounded-full bg-surface-sunken">
                {[12, 55, 82].map((pct) => (
                  <span
                    key={pct}
                    className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface"
                    style={{ left: `${pct}%`, backgroundColor: "var(--signal)" }}
                  />
                ))}
              </div>
              <div className="mt-2 flex justify-between font-mono text-xs text-muted">
                <span>00:00</span>
                <span>round timeline</span>
                <span>06:00</span>
              </div>
            </div>
          </article>
        </section>
      </div>
    </div>
  );
}
