"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { setLocalePreference } from "@/lib/i18n/actions";
import type { Locale, LocalePreference } from "@frame/core/i18n/locale";

const PREFS: LocalePreference[] = ["auto", "en", "fr"];

function GlobeIcon({ className }: { className?: string }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M3 12h18M12 3c2.5 2.5 2.5 15 0 18M12 3c-2.5 2.5-2.5 15 0 18"
        stroke="currentColor"
        strokeWidth="1.7"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 12l5 5L20 6"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// Human label for a preference. `auto` shows which language it resolved to, so
// the choice is never ambiguous ("Automatic · Français").
function usePrefLabels(resolved: Locale) {
  const t = useTranslations("locale");
  const resolvedName = resolved === "fr" ? t("french") : t("english");
  return (pref: LocalePreference): string => {
    if (pref === "auto") return t("autoResolved", { lang: resolvedName });
    if (pref === "fr") return t("french");
    return t("english");
  };
}

// Compact globe dropdown for the public header, auth pages and the app nav.
export function LanguageMenu({
  preference,
  resolved,
}: {
  preference: LocalePreference;
  resolved: Locale;
}) {
  const t = useTranslations("locale");
  const router = useRouter();
  const label = usePrefLabels(resolved);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        btnRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const activeName = resolved === "fr" ? t("french") : t("english");

  function choose(pref: LocalePreference) {
    setOpen(false);
    startTransition(async () => {
      await setLocalePreference(pref);
      router.refresh();
    });
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={btnRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t("change")}
        disabled={pending}
        onClick={() => setOpen((v) => !v)}
        className="frame-focus-ring inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--round-control)] px-2.5 text-sm font-medium transition-colors disabled:opacity-60 sm:px-3"
        style={{ color: "var(--secondary)" }}
      >
        <GlobeIcon className="shrink-0" />
        <span className="hidden sm:inline">{activeName}</span>
      </button>

      {open && (
        <div
          role="menu"
          aria-label={t("label")}
          className="absolute right-0 z-50 mt-2 w-[min(260px,calc(100vw-32px))] overflow-hidden rounded-[var(--round-surface)] border border-line bg-surface p-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.45)]"
        >
          {PREFS.map((pref) => {
            const selected = pref === preference;
            return (
              <button
                key={pref}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => choose(pref)}
                className="frame-focus-ring flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[var(--round-control)] px-3 text-left text-sm transition-colors hover:bg-surface-hover"
                style={{ color: selected ? "var(--ink)" : "var(--secondary)" }}
              >
                <span>{label(pref)}</span>
                {selected && (
                  <span style={{ color: "var(--frame-accent)" }}>
                    <CheckIcon />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// Radio group for Settings → Language. Saves instantly with a transient ack.
export function LanguageSettings({
  preference,
  resolved,
}: {
  preference: LocalePreference;
  resolved: Locale;
}) {
  const t = useTranslations("locale");
  const tSettings = useTranslations("settings");
  const router = useRouter();
  const label = usePrefLabels(resolved);
  const [selected, setSelected] = useState<LocalePreference>(preference);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  function choose(pref: LocalePreference) {
    if (pref === selected && !saved) return;
    setSelected(pref);
    setSaved(false);
    startTransition(async () => {
      await setLocalePreference(pref);
      setSaved(true);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div
        role="radiogroup"
        aria-label={tSettings("languageGroupLabel")}
        className="flex flex-col gap-2 sm:flex-row sm:flex-wrap"
      >
        {PREFS.map((pref) => {
          const isSel = pref === selected;
          return (
            <button
              key={pref}
              type="button"
              role="radio"
              aria-checked={isSel}
              disabled={pending}
              onClick={() => choose(pref)}
              className="frame-focus-ring flex min-h-[44px] flex-1 items-center justify-between gap-3 rounded-[var(--round-control)] border px-4 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-60"
              style={{
                borderColor: isSel ? "var(--frame-accent)" : "var(--line-strong)",
                backgroundColor: isSel ? "var(--surface-raised)" : "transparent",
                color: isSel ? "var(--ink)" : "var(--secondary)",
                boxShadow: isSel ? "0 0 0 1px var(--frame-accent)" : undefined,
              }}
            >
              <span>{label(pref)}</span>
              {isSel && (
                <span style={{ color: "var(--frame-accent)" }}>
                  <CheckIcon />
                </span>
              )}
            </button>
          );
        })}
      </div>
      <p className="h-4 text-xs" aria-live="polite">
        {pending && <span className="text-muted">{t("label")}…</span>}
        {!pending && saved && (
          <span style={{ color: "var(--success)" }}>
            {tSettings("languageUpdated")}
          </span>
        )}
      </p>
    </div>
  );
}
