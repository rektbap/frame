"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  requestPasswordReset,
  type ResetRequestState,
} from "@/lib/auth/actions";

export function ForgotPasswordForm({ notice }: { notice?: string | null }) {
  const [state, formAction, pending] = useActionState<
    ResetRequestState,
    FormData
  >(requestPasswordReset, { error: null, sent: false });

  return (
    <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-16">
      <Link href="/" className="mb-8 text-lg font-semibold tracking-tight">
        Frame
      </Link>
      <h1 className="mb-2 text-2xl font-semibold tracking-tight">
        Reset your password
      </h1>

      {state.sent ? (
        <div className="mt-2">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            If an account exists for that email, we&apos;ve sent a link to reset
            your password. Check your inbox — and your spam folder.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-block text-sm font-medium text-zinc-900 underline-offset-4 hover:underline dark:text-zinc-50"
          >
            Back to log in
          </Link>
        </div>
      ) : (
        <>
          <p className="mb-6 text-sm text-zinc-600 dark:text-zinc-400">
            Enter your email and we&apos;ll send you a link to set a new
            password.
          </p>

          {notice && (
            <p className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300">
              {notice}
            </p>
          )}

          <form action={formAction} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-zinc-700 dark:text-zinc-300">
                Email
              </span>
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                className="rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700"
              />
            </label>

            {state.error && (
              <p className="text-sm text-red-600 dark:text-red-400" role="alert">
                {state.error}
              </p>
            )}

            <button
              type="submit"
              disabled={pending}
              className="mt-2 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-50 transition-colors hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              {pending ? "Sending…" : "Send reset link"}
            </button>
          </form>

          <p className="mt-6 text-sm text-zinc-600 dark:text-zinc-400">
            Remembered it?{" "}
            <Link
              href="/login"
              className="font-medium text-zinc-900 underline-offset-4 hover:underline dark:text-zinc-50"
            >
              Log in
            </Link>
          </p>
        </>
      )}
    </div>
  );
}
