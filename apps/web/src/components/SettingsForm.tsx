"use client";

import { useActionState, useState } from "react";
import { BELT_LEVELS } from "@frame/core/constants";
import { updateProfile, type ProfileState } from "@/lib/profile/actions";
import { cap } from "@frame/core/format";

const BELT_ACCENT: Record<string, string> = {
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

  return (
    <form action={action} className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium text-secondary">
          Belt level
        </legend>
        <div className="flex flex-wrap gap-2">
          {OPTIONS.map((opt) => {
            const selected = belt === opt.value;
            return (
              <label
                key={opt.value || "unset"}
                className="frame-focus-ring cursor-pointer rounded-[var(--round-chip)] border px-3 py-1.5 text-sm transition-colors"
                style={{
                  borderColor: selected
                    ? "var(--frame-accent)"
                    : "var(--line-strong)",
                  color: selected ? "var(--ink)" : "var(--secondary)",
                  backgroundColor: selected
                    ? "var(--surface-raised)"
                    : "transparent",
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
                <span className="inline-flex items-center gap-2">
                  {opt.value && (
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-line-strong"
                      style={{ backgroundColor: BELT_ACCENT[opt.value] }}
                    />
                  )}
                  {opt.label}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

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
