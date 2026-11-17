"use client";

import { useActionState } from "react";
import { BELT_LEVELS } from "@frame/core/constants";
import { updateProfile, type ProfileState } from "@/lib/profile/actions";
import { cap } from "@frame/core/format";

export function SettingsForm({ initialBelt }: { initialBelt: string | null }) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(
    updateProfile,
    { error: null, saved: false },
  );

  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-secondary">Belt level</span>
        <select
          name="belt_level"
          defaultValue={initialBelt ?? ""}
          className="rounded-[var(--round-input)] border border-line bg-transparent px-3 py-2 text-sm text-ink outline-none focus:border-line-strong"
        >
          <option value="">Not set</option>
          {BELT_LEVELS.map((belt) => (
            <option key={belt} value={belt}>
              {cap(belt)}
            </option>
          ))}
        </select>
      </label>

      {state.error && (
        <p className="text-sm" style={{ color: "var(--danger)" }} role="alert">
          {state.error}
        </p>
      )}
      {state.saved && (
        <p className="text-sm" style={{ color: "var(--success)" }}>
          Saved.
        </p>
      )}

      <div>
        <button
          type="submit"
          disabled={pending}
          className="rounded-[var(--round-control)] px-4 py-2 text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-60"
          style={{ backgroundColor: "var(--ink)", color: "var(--page)" }}
        >
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}
