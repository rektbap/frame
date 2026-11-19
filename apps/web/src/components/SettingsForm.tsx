"use client";

import { useActionState, useState } from "react";
import { BELT_LEVELS } from "@frame/core/constants";
import { updateProfile, type ProfileState } from "@/lib/profile/actions";
import { cap } from "@frame/core/format";

// Preview accents. Unset falls back to the app default (#7ca7fa). These mirror
// the belt tokens so the preview matches what the shell renders after save.
const BELT_ACCENT: Record<string, string> = {
  "": "#7ca7fa",
  white: "var(--belt-white)",
  blue: "var(--belt-blue)",
  purple: "var(--belt-purple)",
  brown: "var(--belt-brown)",
  black: "var(--belt-black)",
};

const OPTIONS = [
  { value: "", label: "Unset" },
  ...BELT_LEVELS.map((belt) => ({ value: belt, label: cap(belt) })),
];

export function SettingsForm({ initialBelt }: { initialBelt: string | null }) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(
    updateProfile,
    { error: null, saved: false },
  );
  const [belt, setBelt] = useState(initialBelt ?? "");
  const accent = BELT_ACCENT[belt] ?? "#7ca7fa";

  return (
    <form action={action} className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-3">
        <legend className="text-sm font-medium text-secondary">
          Belt level
        </legend>
        <div className="flex flex-wrap gap-2">
          {OPTIONS.map((opt) => {
            const selected = belt === opt.value;
            const swatch = BELT_ACCENT[opt.value] ?? "#7ca7fa";
            return (
              <label
                key={opt.value || "unset"}
                className="frame-focus-ring cursor-pointer rounded-[var(--round-control)] border px-4 py-2.5 transition-colors"
                style={{
                  borderColor: selected
                    ? "var(--frame-accent)"
                    : "var(--line-strong)",
                  backgroundColor: selected
                    ? "var(--surface-raised)"
                    : "transparent",
                  boxShadow: selected ? "0 0 0 1px var(--frame-accent)" : undefined,
                }}
              >
                <input
                  type="radio"
                  name="belt_level"
                  value={opt.value}
                  checked={selected}
                  onChange={() => setBelt(opt.value)}
                  className="sr-only"
                />
                <span className="flex flex-col items-center gap-2">
                  {/* Belt mini-bar with a rank tab */}
                  <span
                    className="relative h-2 w-12 overflow-hidden rounded-full border border-line-strong"
                    style={{
                      backgroundColor: opt.value ? swatch : "transparent",
                    }}
                    aria-hidden="true"
                  >
                    {opt.value && (
                      <span
                        className="absolute right-1.5 top-0 h-full w-2"
                        style={{
                          backgroundColor:
                            opt.value === "black"
                              ? "var(--frame-logo-red)"
                              : "rgba(0,0,0,0.35)",
                        }}
                      />
                    )}
                  </span>
                  <span
                    className="text-xs font-medium"
                    style={{
                      color: selected ? "var(--ink)" : "var(--secondary)",
                    }}
                  >
                    {opt.label}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Live preview of the selected accent (before save) */}
      <div className="rounded-[var(--round-surface)] border border-line bg-surface p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
          Preview
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <span
            className="inline-flex items-center rounded-[var(--round-control)] px-3.5 py-2 text-sm font-semibold"
            style={{ backgroundColor: accent, color: "#0b0f17" }}
          >
            Primary action
          </span>
          <span className="flex items-center gap-2 text-xs text-secondary">
            <span
              className="h-3.5 w-3.5 rounded-full border-2 border-surface"
              style={{
                backgroundColor: accent,
                boxShadow: `0 0 0 4px color-mix(in srgb, ${accent} 28%, transparent)`,
              }}
            />
            Active marker
          </span>
        </div>
        <p className="mt-3 text-xs text-muted">
          How your accent appears across the app after saving.
        </p>
      </div>

      {state.error && (
        <p className="text-sm" style={{ color: "var(--danger)" }} role="alert">
          {state.error}
        </p>
      )}
      {state.saved && (
        <p className="text-sm" style={{ color: "var(--success)" }}>
          Saved. Your accent updates across the app.
        </p>
      )}

      <div>
        <button
          type="submit"
          disabled={pending}
          className="frame-focus-ring rounded-[var(--round-control)] px-4 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-60"
          style={{
            backgroundColor: "var(--frame-accent)",
            color: "var(--frame-on-accent)",
          }}
        >
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}
