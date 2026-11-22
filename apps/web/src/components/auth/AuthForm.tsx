"use client";

import Link from "next/link";
import Image from "next/image";
import { useActionState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { FrameMark } from "@/components/brand/FrameMark";
import type { AuthState } from "@/lib/auth/actions";

type Props = {
  mode: "login" | "signup";
  action: (prev: AuthState, formData: FormData) => Promise<AuthState>;
  localeSlot?: ReactNode;
};

const BELT_STRIPE =
  "linear-gradient(90deg,#222b34 0 28%,var(--frame-logo-red) 28% 89%,#f6f3ee 89%)";

const inputClass =
  "frame-focus-ring rounded-[var(--round-input)] border border-line bg-surface px-3 py-2.5 text-sm text-ink outline-none transition-colors focus:border-line-strong";

export function AuthForm({ mode, action, localeSlot }: Props) {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    action,
    { error: null },
  );
  const t = useTranslations("auth");
  const tErr = useTranslations("authError");
  const isLogin = mode === "login";
  const title = isLogin ? t("loginTitle") : t("signupTitle");
  const submit = isLogin ? t("loginSubmit") : t("signupSubmit");
  const pendingLabel = isLogin ? t("loginPending") : t("signupPending");
  const altText = isLogin ? t("needAccount") : t("haveAccount");
  const altHref = isLogin ? "/signup" : "/login";
  const altLink = isLogin ? t("signupSubmit") : t("loginSubmit");

  return (
    <div data-scope="marketing" className="relative flex min-h-full flex-1">
      {localeSlot && (
        <div className="absolute right-4 top-4 z-10 sm:right-6 sm:top-6">
          {localeSlot}
        </div>
      )}
      {/* Editorial panel — desktop only; brand imagery, decorative */}
      <aside className="relative hidden w-1/2 overflow-hidden lg:block">
        <Image
          src="/brand/grip-detail.webp"
          alt=""
          fill
          priority
          sizes="50vw"
          className="object-cover"
          style={{ objectPosition: "center 40%" }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg,color-mix(in srgb,var(--frame-bg) 55%,transparent) 0%,color-mix(in srgb,var(--frame-bg) 30%,transparent) 45%,color-mix(in srgb,var(--frame-bg) 90%,transparent) 100%)",
          }}
        />
        <div className="relative z-10 flex h-full flex-col justify-between p-10">
          <FrameMark className="h-9 w-auto" />
          <div>
            <p className="flex items-center gap-3 text-[11px] font-extrabold uppercase tracking-[0.2em] text-[color-mix(in_srgb,var(--frame-purple-glow)_80%,white)]">
              <span
                aria-hidden="true"
                className="h-1.5 w-[26px] shrink-0 rounded-[1px]"
                style={{ background: BELT_STRIPE }}
              />
              {t("asideEyebrow")}
            </p>
            <p className="mt-4 max-w-sm text-[26px] font-bold leading-tight tracking-tight text-ink">
              {t("asideTagline")}
            </p>
          </div>
        </div>
      </aside>

      {/* Form column */}
      <div className="flex w-full flex-col justify-center px-6 py-14 lg:w-1/2 lg:px-16">
        <div className="mx-auto w-full max-w-sm">
          <Link
            href="/"
            aria-label={t("homeAria")}
            className="frame-focus-ring mb-8 inline-block w-fit rounded-[var(--round-control)] lg:hidden"
          >
            <FrameMark className="h-9 w-auto" />
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            {title}
          </h1>
          <p className="mb-6 mt-1.5 text-sm text-secondary">
            {t("subtitle")}
          </p>

          <form action={formAction} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-secondary">{t("email")}</span>
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                className={inputClass}
              />
            </label>

            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-secondary">{t("password")}</span>
              <input
                name="password"
                type="password"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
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
                {t("forgotPassword")}
              </Link>
            )}

            {state.error && (
              <p
                className="text-sm"
                style={{ color: "var(--danger)" }}
                role="alert"
              >
                {tErr(state.error)}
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
              {pending ? pendingLabel : submit}
            </button>
          </form>

          <p className="mt-6 text-sm text-secondary">
            {altText}{" "}
            <Link
              href={altHref}
              className="font-medium underline-offset-4 hover:underline"
              style={{ color: "var(--frame-link)" }}
            >
              {altLink}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
