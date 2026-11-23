import Link from "next/link";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { FrameMark } from "@/components/brand/FrameMark";
import { LanguageMenuSlot } from "@/components/i18n/LanguageSlots";

// Marketing landing. Public surface → brand purple accent via data-scope.
// Server component: reads the session (read-only) so CTAs point to the right
// place for signed-in vs. anonymous visitors. No functional/auth changes.

const BELT_STRIPE =
  "linear-gradient(90deg,#222b34 0 28%,var(--frame-logo-red) 28% 89%,#f6f3ee 89%)";

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-3 text-[11px] font-extrabold uppercase tracking-[0.2em] text-[color-mix(in_srgb,var(--frame-purple-glow)_80%,white)]">
      <span
        aria-hidden="true"
        className="h-1.5 w-[26px] shrink-0 rounded-[1px]"
        style={{ background: BELT_STRIPE }}
      />
      {children}
    </p>
  );
}

function Overline({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[11px] font-extrabold uppercase tracking-[0.19em] text-[var(--frame-purple-glow)]">
      {children}
    </p>
  );
}

function PrimaryCta({
  href,
  children,
  arrow = "↗",
}: {
  href: string;
  children: string;
  arrow?: string;
}) {
  return (
    <Link
      href={href}
      className="frame-focus-ring inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[var(--round-control)] px-6 text-sm font-bold transition-[background-color] hover:bg-[var(--frame-accent-hover)]"
      style={{
        backgroundColor: "var(--frame-accent)",
        color: "var(--frame-on-accent)",
      }}
    >
      {children}
      <span aria-hidden="true">{arrow}</span>
    </Link>
  );
}

function SecondaryCta({
  href,
  children,
  arrow = "↘",
}: {
  href: string;
  children: string;
  arrow?: string;
}) {
  return (
    <Link
      href={href}
      className="frame-focus-ring inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[var(--round-control)] border border-line-strong px-6 text-sm font-semibold text-ink transition-colors hover:border-ink"
    >
      {children}
      <span aria-hidden="true">{arrow}</span>
    </Link>
  );
}

// Process strip + demo field labels, keyed into the `landing` catalog. The demo
// field labels mirror the real /videos/[id] InsightCard labels for recognition.
const PROCESS = ["step1", "step2", "step3"] as const;
const PROCESS_NO: Record<(typeof PROCESS)[number], string> = {
  step1: "01",
  step2: "02",
  step3: "03",
};
const DEMO_FIELDS = [
  "WhatHappened",
  "LikelyCause",
  "Correction",
  "Drill",
] as const;

export default async function Home() {
  const t = await getTranslations("landing");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const signedIn = Boolean(user);

  const heroPrimary = {
    href: signedIn ? "/upload" : "/signup",
    label: t("ctaUploadRoll"),
  };
  const closingCta = signedIn
    ? { href: "/dashboard", label: t("closingCtaGo") }
    : { href: "/signup", label: t("closingCtaStart") };

  return (
    <div data-scope="marketing" className="flex flex-1 flex-col bg-page">
      {/* ── Header ───────────────────────────────────────────── */}
      <header className="relative z-10 border-b border-line bg-[color-mix(in_srgb,var(--frame-bg)_70%,black)]">
        <div className="mx-auto flex h-[72px] max-w-[1240px] items-center justify-between px-4 sm:px-8">
          <Link
            href="/"
            aria-label={t("homeAria")}
            className="frame-focus-ring rounded-[var(--round-control)]"
          >
            {/* Knot-only on very narrow screens so the longer wordmark never
                crowds the nav; full lockup from sm up. */}
            <FrameMark variant="mark" className="h-8 w-auto sm:hidden" />
            <FrameMark className="hidden h-10 w-auto sm:block" />
          </Link>
          <nav
            aria-label="Primary"
            className="flex items-center gap-2 text-sm sm:gap-5"
          >
            <a
              href="#how"
              className="frame-focus-ring hidden rounded-[var(--round-control)] px-1 py-1 font-medium text-secondary transition-colors hover:text-ink sm:block"
            >
              {t("navHowItWorks")}
            </a>
            <LanguageMenuSlot />
            {signedIn ? (
              <PrimaryCta href="/dashboard" arrow="↗">
                {t("navGoToRolls")}
              </PrimaryCta>
            ) : (
              <>
                <Link
                  href="/login"
                  className="frame-focus-ring whitespace-nowrap rounded-[var(--round-control)] px-1 py-1 font-medium text-secondary transition-colors hover:text-ink"
                >
                  {t("navLogIn")}
                </Link>
                <PrimaryCta href="/signup" arrow="↗">
                  {t("navGetStarted")}
                </PrimaryCta>
              </>
            )}
          </nav>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* ── Hero ───────────────────────────────────────────── */}
        <section className="relative overflow-hidden bg-page lg:min-h-[670px]">
          {/* Desktop full-bleed photo */}
          <div className="absolute inset-0 hidden lg:block">
            <Image
              src="/brand/hero-bjj-desktop.webp"
              alt="Two Brazilian jiu-jitsu athletes mid-exchange in a guard pass"
              fill
              priority
              sizes="100vw"
              className="object-cover"
              style={{ objectPosition: "center 54%" }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(90deg,var(--frame-bg) 0%,var(--frame-bg) 12%,color-mix(in srgb,var(--frame-bg) 96%,transparent) 29%,color-mix(in srgb,var(--frame-bg) 78%,transparent) 44%,color-mix(in srgb,var(--frame-bg) 16%,transparent) 72%,transparent 100%),linear-gradient(0deg,var(--frame-bg) 0%,transparent 26%)",
              }}
            />
          </div>

          {/* Copy */}
          <div className="relative z-[2] mx-auto max-w-[1240px] px-4 sm:px-8">
            <div className="max-w-[560px] pt-20 pb-10 lg:max-w-[620px] lg:pt-28 lg:pb-32">
              <Eyebrow>{t("eyebrow")}</Eyebrow>
              <h1 className="mt-6 text-[clamp(3rem,8vw,5.75rem)] font-bold leading-[0.96] tracking-[-0.045em] text-ink">
                {t("heroTitleLead")}{" "}
                <span
                  className="whitespace-nowrap"
                  style={{ color: "var(--frame-purple-glow)" }}
                >
                  {t("heroTitleHighlight")}
                </span>
              </h1>
              <p className="mt-6 max-w-[520px] text-[17px] leading-[1.65] text-[color-mix(in_srgb,var(--frame-text)_82%,var(--frame-text-secondary))]">
                {t("heroSubtitle")}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <PrimaryCta href={heroPrimary.href}>
                  {heroPrimary.label}
                </PrimaryCta>
                <SecondaryCta href="#how">{t("ctaSeeHow")}</SecondaryCta>
              </div>
              <p className="mt-6 text-xs text-muted">
                {t("builtForMat")}{" "}
                <span
                  aria-hidden="true"
                  className="px-1.5 font-bold"
                  style={{ color: "var(--frame-logo-red)" }}
                >
                  /
                </span>{" "}
                {t("notReplacement")}
              </p>
            </div>
          </div>

          {/* Desktop illustrative annotation */}
          <div className="absolute bottom-14 right-[5.5%] z-[3] hidden max-w-[306px] rounded-[10px] border border-[color-mix(in_srgb,var(--frame-purple-glow)_55%,transparent)] bg-[color-mix(in_srgb,var(--frame-bg)_87%,transparent)] p-4 backdrop-blur-md lg:block">
            <div className="flex justify-between text-[10px] font-extrabold uppercase tracking-[0.18em] text-[color-mix(in_srgb,var(--frame-purple-glow)_75%,white)]">
              <span>{t("annotationLabel")}</span>
              <span className="tabular-nums">00:52</span>
            </div>
            <p className="mt-2 text-[17px] font-bold text-ink">
              {t("annotationTitle")}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-secondary">
              {t("annotationBody")}
            </p>
          </div>

          {/* Mobile photo, below the copy */}
          <div className="relative h-[340px] w-full sm:h-[400px] lg:hidden">
            <Image
              src="/brand/hero-bjj-mobile.webp"
              alt="Two Brazilian jiu-jitsu athletes mid-exchange in a guard pass"
              fill
              priority
              sizes="100vw"
              className="object-cover"
              style={{ objectPosition: "center center" }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(0deg,var(--frame-bg) 0%,transparent 42%)",
              }}
            />
          </div>
        </section>

        {/* ── Process strip ──────────────────────────────────── */}
        <section
          id="how"
          className="border-y border-line bg-[color-mix(in_srgb,var(--frame-surface)_55%,var(--frame-bg))]"
        >
          <div className="mx-auto grid max-w-[1240px] grid-cols-1 gap-3 px-6 py-7 sm:px-8 md:grid-cols-3 md:gap-0">
            {PROCESS.map((step, i) => (
              <div
                key={step}
                className={`flex items-center gap-5 py-2 md:py-1 ${
                  i > 0
                    ? "md:border-l md:border-line-strong md:pl-7"
                    : ""
                } ${i < PROCESS.length - 1 ? "border-b border-line md:border-b-0 pb-4 md:pb-1" : ""}`}
              >
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line-strong text-xs font-bold tabular-nums"
                  style={{ color: "var(--frame-purple-glow)" }}
                >
                  {PROCESS_NO[step]}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-ink">
                    {t(`${step}Title`)}
                  </span>
                  <span className="mt-1 block text-xs text-secondary">
                    {t(`${step}Body`)}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* ── Section 2 — the product ────────────────────────── */}
        <section className="mx-auto max-w-[1240px] px-6 py-20 sm:px-8 lg:py-28">
          <div className="grid items-center gap-12 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16">
            {/* Illustrative mini-workspace */}
            <div>
              <div className="rounded-[14px] border border-line-strong bg-surface p-3 shadow-[0_22px_64px_rgba(0,0,0,0.33)]">
                <div className="relative aspect-[16/9] overflow-hidden rounded-[8px] bg-surface-raised">
                  <Image
                    src="/brand/editorial-roll-preview.webp"
                    alt="Illustrative Brazilian jiu-jitsu grappling exchange"
                    fill
                    sizes="(max-width: 1024px) 100vw, 580px"
                    className="object-cover"
                    style={{ objectPosition: "65% 53%" }}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(0deg,rgba(4,6,12,0.75) 0%,transparent 34%)",
                    }}
                  />
                  {/* Corner brackets (marketing decoration only) */}
                  <span
                    aria-hidden="true"
                    className="absolute left-3.5 top-3.5 h-6 w-6 border-l-2 border-t-2"
                    style={{ borderColor: "var(--frame-purple-glow)" }}
                  />
                  <span
                    aria-hidden="true"
                    className="absolute bottom-3.5 right-3.5 h-6 w-6 border-b-2 border-r-2"
                    style={{ borderColor: "var(--frame-purple-glow)" }}
                  />
                  <p className="absolute bottom-4 left-4 font-mono text-xs font-bold tabular-nums text-white">
                    ▶ 00:52{" "}
                    <span className="text-[color-mix(in_srgb,white_65%,transparent)]">
                      / 04:59
                    </span>
                  </p>
                </div>
                {/* Static illustrative timeline */}
                <div className="relative mx-1 mt-4 mb-2 h-1.5 rounded-[var(--round-chip)] bg-surface-raised">
                  <span
                    className="absolute inset-y-0 left-0 w-[28%] rounded-[var(--round-chip)]"
                    style={{ backgroundColor: "var(--frame-accent)" }}
                  />
                  {["22%", "56%", "81%"].map((l) => (
                    <span
                      key={l}
                      className="absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full border-2 border-surface"
                      style={{ left: l, backgroundColor: "var(--frame-purple-glow)" }}
                    />
                  ))}
                </div>
                <div className="flex gap-2 px-1 pt-1">
                  {[
                    { n: "01", t: "00:52", active: true },
                    { n: "02", t: "02:14", active: false },
                    { n: "03", t: "03:36", active: false },
                  ].map((c) => (
                    <span
                      key={c.n}
                      className="flex flex-1 items-center gap-2 rounded-[6px] border px-3 py-2 font-mono text-xs tabular-nums"
                      style={{
                        borderColor: c.active
                          ? "color-mix(in srgb,var(--frame-purple-glow) 60%,transparent)"
                          : "var(--line)",
                        color: c.active ? "var(--ink)" : "var(--secondary)",
                        backgroundColor: c.active
                          ? "var(--surface-raised)"
                          : "transparent",
                      }}
                    >
                      {c.n} {c.t}
                    </span>
                  ))}
                </div>
              </div>
              <p className="mt-3 text-xs text-muted">
                {t("illustrativeInterface")}
              </p>
            </div>

            {/* Example output */}
            <div>
              <Overline>{t("productOverline")}</Overline>
              <h2 className="mt-4 text-[clamp(2.1rem,4.5vw,3.5rem)] font-bold leading-[1.04] tracking-[-0.045em] text-ink">
                {t("productTitle")}
              </h2>
              <p className="mt-5 max-w-[500px] text-base leading-[1.75] text-secondary">
                {t("productBody")}
              </p>
              <div className="mt-7 rounded-[14px] border border-line-strong bg-surface-raised p-6">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[color-mix(in_srgb,var(--frame-purple-glow)_80%,white)]">
                  {t("demoKeyMoment")}{"  "}/{"  "}
                  <span className="tabular-nums">00:52</span>
                </p>
                <h3 className="mt-3 text-xl font-bold text-ink">
                  {t("demoTitle")}
                </h3>
                <dl className="mt-1">
                  {DEMO_FIELDS.map((f) => (
                    <div key={f}>
                      <dt className="mt-4 text-xs font-medium text-muted">
                        {t(`demo${f}Label`)}
                      </dt>
                      <dd className="mt-1 text-sm leading-relaxed text-secondary">
                        {t(`demo${f}Body`)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
              <p className="mt-3 text-xs text-muted">{t("illustrativeExample")}</p>
            </div>
          </div>
        </section>

        {/* ── Section 3 — craft ──────────────────────────────── */}
        <section className="relative overflow-hidden border-y border-line bg-[color-mix(in_srgb,var(--frame-surface)_40%,var(--frame-bg))]">
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              backgroundImage: "url('/brand/gi-weave.svg')",
              opacity: 0.16,
            }}
          />
          <div className="relative mx-auto grid max-w-[1240px] items-center gap-12 px-6 py-20 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:py-28">
            <div>
              <Overline>{t("craftOverline")}</Overline>
              <h2 className="mt-4 text-[clamp(2.1rem,4.5vw,3.5rem)] font-bold leading-[1.04] tracking-[-0.045em] text-ink">
                {t("craftTitle")}
              </h2>
              <p className="mt-5 max-w-[500px] text-base leading-[1.75] text-secondary">
                {t("craftBody")}
              </p>
              <span
                aria-hidden="true"
                className="mt-8 block h-[3px] w-[100px] rounded-full"
                style={{
                  background:
                    "linear-gradient(90deg,var(--frame-purple) 0 44%,color-mix(in srgb,var(--frame-purple) 50%,black) 44% 67%,var(--frame-logo-red) 67% 83%,transparent 83%)",
                }}
              />
            </div>
            <div className="relative h-[300px] overflow-hidden rounded-[14px] sm:h-[360px]">
              <Image
                src="/brand/grip-detail.webp"
                alt="Close-up of a Brazilian jiu-jitsu grip and sleeve control"
                fill
                sizes="(max-width: 1024px) 100vw, 640px"
                className="object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(95deg,transparent,color-mix(in srgb,var(--frame-bg) 25%,transparent))",
                }}
              />
            </div>
          </div>
        </section>

        {/* ── Closing CTA ────────────────────────────────────── */}
        <section className="bg-page px-6 py-24 text-center sm:px-8">
          <div className="mx-auto max-w-[760px]">
            <Overline>{t("closingOverline")}</Overline>
            <h2 className="mt-4 text-[clamp(2rem,4.5vw,3rem)] font-bold leading-[1.05] tracking-[-0.045em] text-ink">
              {t("closingTitle")}
            </h2>
            <p className="mx-auto mt-5 max-w-[540px] text-base leading-[1.65] text-secondary">
              {t("closingBody")}
            </p>
            <div className="mt-7 flex justify-center">
              <PrimaryCta href={closingCta.href}>{closingCta.label}</PrimaryCta>
            </div>
            <p className="mt-7 text-[11px] uppercase tracking-[0.15em] text-muted">
              {t("closingTagline")}
            </p>
          </div>
        </section>
      </main>

      {/* ── Footer ───────────────────────────────────────────── */}
      <footer className="border-t border-line bg-page">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-4 px-6 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <FrameMark className="h-6 w-auto" />
          <p className="text-xs leading-relaxed text-muted">
            {t("footerDisclaimer")}
          </p>
        </div>
      </footer>
    </div>
  );
}
