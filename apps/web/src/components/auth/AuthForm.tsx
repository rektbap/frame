"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FrameMark } from "@/components/brand/FrameMark";
import type { AuthState } from "@/lib/auth/actions";

type Props = {
  mode: "login" | "signup";
  action: (prev: AuthState, formData: FormData) => Promise<AuthState>;
};

const copy = {
  login: {
    title: "Log in",
    submit: "Log in",
    pending: "Logging in…",
    altText: "Need an account?",
    altHref: "/signup",
    altLink: "Sign up",
  },
  signup: {
    title: "Create your account",
    submit: "Create account",
    pending: "Creating account…",
    altText: "Already have an account?",
    altHref: "/login",
    altLink: "Log in",
  },
} as const;

const inputClass =
  "frame-focus-ring rounded-[var(--round-input)] border border-line bg-surface px-3 py-2.5 text-sm text-ink outline-none transition-colors focus:border-line-strong";

export function AuthForm({ mode, action }: Props) {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    action,
    { error: null },
  );
  const t = copy[mode];

  return (
    <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-16">
      <Link
        href="/"
        aria-label="Frame home"
        className="frame-focus-ring mb-8 w-fit rounded-[var(--round-control)]"
      >
        <FrameMark className="h-7 w-auto" />
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight text-ink">
        {t.title}
      </h1>
      <p className="mb-6 mt-1.5 text-sm text-secondary">
        See the moments that matter in your rolls.
      </p>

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

        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-secondary">Password</span>
          <input
            name="password"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            required
            minLength={6}
            className={inputClass}
          />
        </label>

        {mode === "login" && (
          <Link
            href="/forgot-password"
            className="-mt-2 self-end text-sm underline-offset-4 hover:underline"
            style={{ color: "var(--frame-link)" }}
          >
            Forgot password?
          </Link>
        )}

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
          {pending ? t.pending : t.submit}
        </button>
      </form>

      <p className="mt-6 text-sm text-secondary">
        {t.altText}{" "}
        <Link
          href={t.altHref}
          className="font-medium underline-offset-4 hover:underline"
          style={{ color: "var(--frame-link)" }}
        >
          {t.altLink}
        </Link>
      </p>
    </div>
  );
}
