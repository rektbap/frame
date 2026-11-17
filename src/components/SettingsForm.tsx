"use client";

import { useActionState } from "react";
import { BELT_LEVELS } from "@/lib/constants";
import { updateProfile, type ProfileState } from "@/lib/profile/actions";

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function SettingsForm({ initialBelt }: { initialBelt: string | null }) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(
    updateProfile,
    { error: null, saved: false },
  );

  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-zinc-700 dark:text-zinc-300">
          Belt level
        </span>
        <select
          name="belt_level"
          defaultValue={initialBelt ?? ""}
          className="rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700"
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
        <p className="text-sm text-red-600 dark:text-red-400" role="alert">
          {state.error}
        </p>
      )}
      {state.saved && (
        <p className="text-sm text-green-600 dark:text-green-400">Saved.</p>
      )}

      <div>
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-50 transition-colors hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}
