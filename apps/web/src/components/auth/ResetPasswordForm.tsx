"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FrameMark } from "@/components/brand/FrameMark";
import { updatePassword, type AuthState } from "@/lib/auth/actions";

const inputClass =
  "frame-focus-ring rounded-[var(--round-input)] border border-line bg-surface px-3 py-2.5 text-sm text-ink outline-none transition-colors focus:border-line-strong";

export function ResetPasswordForm() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    updatePassword,
    { error: null },
  );

  return (
    <div
      data-scope="marketing"
      className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-16"
    >
      <Link
        href="/"
        aria-label="MatReplay home"
        className="frame-focus-ring mb-8 w-fit rounded-[var(--round-control)]"
      >
        <FrameMark className="h-9 w-auto" />
      </Link>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight text-ink">
        Set a new password
      </h1>

      <form action={formAction} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-secondary">New password</span>
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={6}
            className={inputClass}
          />
        </label>

        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-secondary">
            Confirm new password
          </span>
          <input
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={6}
            className={inputClass}
          />
        </label>

        {state.error && (
          <p className="text-sm" style={{ color: "var(--danger)" }} role="alert">
            {state.error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="frame-focus-ring mt-2 rounded-[var(--round-control)] px-4 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-60"
          style={{
            backgroundColor: "var(--frame-accent)",
            color: "var(--frame-on-accent)",
          }}
        >
          {pending ? "Saving…" : "Update password"}
        </button>
      </form>
    </div>
  );
}
