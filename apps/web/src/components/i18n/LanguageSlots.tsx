import { getLocale } from "next-intl/server";
import { getLocalePreference } from "@/lib/i18n/preference";
import { LOCALES_ENABLED } from "@/lib/flags";
import {
  LanguageMenu,
  LanguageSettings,
} from "@/components/i18n/LanguageSelector";
import type { Locale } from "@frame/core/i18n/locale";

// Server slots that read the stored preference (cookie) + the resolved locale
// and hand them to the client selector. Both render nothing while the French
// exposure flag is off, so the selector only appears once French is live.

export async function LanguageMenuSlot() {
  if (!LOCALES_ENABLED) return null;
  const [preference, locale] = await Promise.all([
    getLocalePreference(),
    getLocale(),
  ]);
  return <LanguageMenu preference={preference} resolved={locale as Locale} />;
}

export async function LanguageSettingsSlot() {
  if (!LOCALES_ENABLED) return null;
  const [preference, locale] = await Promise.all([
    getLocalePreference(),
    getLocale(),
  ]);
  return (
    <LanguageSettings preference={preference} resolved={locale as Locale} />
  );
}
