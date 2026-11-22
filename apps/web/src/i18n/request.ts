import { getRequestConfig } from "next-intl/server";
import { cookies, headers } from "next/headers";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  isPreference,
  resolveLocale,
  type Locale,
} from "@frame/core/i18n/locale";
import { LOCALES_ENABLED } from "@/lib/flags";

// Resolve the locale for the current request from the preference cookie and the
// browser's Accept-Language header (the deterministic contract lives in
// @frame/core). When the French exposure flag is off we force English, so the
// whole app renders exactly as before this feature.
export async function resolveRequestLocale(): Promise<Locale> {
  if (!LOCALES_ENABLED) return DEFAULT_LOCALE;
  const cookieStore = await cookies();
  const raw = cookieStore.get(LOCALE_COOKIE)?.value;
  const preference = isPreference(raw) ? raw : "auto";
  const headerStore = await headers();
  return resolveLocale(preference, headerStore.get("accept-language"));
}

// next-intl request config (cookie-based, no locale route prefixes). Runs on the
// server for every render; the matching catalog is sent to the client provider.
export default getRequestConfig(async () => {
  const locale = await resolveRequestLocale();
  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
