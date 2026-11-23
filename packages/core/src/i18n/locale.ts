// MatReplay — locale primitives and the deterministic precedence contract.
//
// Pure and dependency-free so it can be unit-tested directly (node --test) and
// reused on server and client. The Next.js-specific wiring (reading cookies /
// Accept-Language headers, the next-intl request config) lives in the web app;
// the actual *decision* of which locale to render lives here.

export const LOCALES = ["en", "fr"] as const;
export type Locale = (typeof LOCALES)[number];

// The stored preference. `auto` means "follow the browser"; it is never a third
// rendered locale — it always resolves to exactly `en` or `fr`.
export type LocalePreference = "auto" | Locale;

export const DEFAULT_LOCALE: Locale = "en";

// Name of the SameSite cookie holding the preference (`auto | en | fr`).
export const LOCALE_COOKIE = "locale_pref";

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "fr";
}

export function isPreference(value: unknown): value is LocalePreference {
  return value === "auto" || value === "en" || value === "fr";
}

// Native endonyms for the selector (never translated into the other language).
export const LOCALE_LABELS: Record<Locale, string> = {
  en: "English",
  fr: "Français",
};

type ParsedTag = { base: string; q: number };

// Parse an Accept-Language header into language bases sorted by descending
// q-weight. `fr-CH,fr;q=0.9,en;q=0.8` -> [fr, fr, en].
function parseAcceptLanguage(header: string): ParsedTag[] {
  return header
    .split(",")
    .map((part): ParsedTag | null => {
      const [tag, ...params] = part.trim().split(";");
      const base = tag.trim().toLowerCase().split("-")[0];
      if (!base) return null;
      let q = 1;
      for (const p of params) {
        const m = p.trim().match(/^q=(\d(?:\.\d+)?)$/);
        if (m) q = parseFloat(m[1]);
      }
      return { base, q: Number.isFinite(q) ? q : 0 };
    })
    .filter((t): t is ParsedTag => t !== null)
    .sort((a, b) => b.q - a.q);
}

// First-visit detection: the highest-weighted supported language wins; any
// French variant (fr-FR / fr-CH / fr-CA …) resolves to French, otherwise
// English. Unsupported languages fall through to the English default.
export function localeFromAcceptLanguage(
  header: string | null | undefined,
): Locale {
  if (!header) return DEFAULT_LOCALE;
  for (const { base } of parseAcceptLanguage(header)) {
    if (base === "fr") return "fr";
    if (base === "en") return "en";
  }
  return DEFAULT_LOCALE;
}

// The precedence contract: an explicit `en`/`fr` preference always wins; `auto`
// (or a missing/garbage value) resolves from the browser's Accept-Language,
// falling back to English. Deterministic and side-effect free.
export function resolveLocale(
  preference: LocalePreference | null | undefined,
  acceptLanguage: string | null | undefined,
): Locale {
  if (preference === "en" || preference === "fr") return preference;
  return localeFromAcceptLanguage(acceptLanguage);
}
