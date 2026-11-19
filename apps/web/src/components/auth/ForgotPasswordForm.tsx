"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FrameMark } from "@/components/brand/FrameMark";
import {
  requestPasswordReset,
  type ResetRequestState,
} from "@/lib/auth/actions";

const inputClass =
  "frame-focus-ring rounded-[var(--round-input)] border border-line bg-surface px-3 py-2.5 text-sm text-ink outline-none transition-colors focus:border-line-strong";

export function ForgotPasswordForm({ notice }: { notice?: string | null }) {
  const [state, formAction, pending] = useActionState<
    ResetRequestState,
    FormData
  >(requestPasswordReset, { error: null, sent: false });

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
      <h1 className="mb-2 text-2xl font-semibold tracking-tight text-ink">
        Reset your password
      </h1>

      {state.sent ? (
        <div className="mt-2">
          <p className="text-sm leading-relaxed text-secondary">
            If an account exists for that email, we&apos;ve sent a link to reset
            your password. Check your inbox — and your spam folder.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-block text-sm font-medium underline-offset-4 hover:underline"
            style={{ color: "var(--frame-link)" }}
          >
            Back to log in
          </Link>
        </div>
      ) : (
        <>
          <p className="mb-6 text-sm leading-relaxed text-secondary">
            Enter your email and we&apos;ll send you a link to set a new
            password.
          </p>

          {notice && (
            <p
              className="mb-4 rounded-[var(--round-control)] border px-3 py-2 text-sm"
              style={{
                borderColor:
                  "color-mix(in srgb, var(--warning) 35%, transparent)",
                backgroundColor:
                  "color-mix(in srgb, var(--warning) 10%, transparent)",
                color: "var(--warning)",
              }}
            >
              {notice}
            </p>
          )}

          <form action={formAction} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-secondary">Email</span>
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                className={inputClass}
              />
            </label>

            {state.error && (
              <p
                className="text-sm"
                style={{ color: "var(--danger)" }}
                role="alert"
              >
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
              {pending ? "Sending…" : "Send reset link"}
            </button>
          </form>

          <p className="mt-6 text-sm text-secondary">
            Remembered it?{" "}
            <Link
              href="/login"
              className="font-medium underline-offset-4 hover:underline"
              style={{ color: "var(--frame-link)" }}
            >
              Log in
            </Link>
          </p>
        </>
      )}
    </div>
  );
}
