import { cookies } from "next/headers";
import {
  LOCALE_COOKIE,
  isPreference,
  type LocalePreference,
} from "@frame/core/i18n/locale";

// The stored preference (`auto | en | fr`) for the current visitor, read from the
// cookie. Server components use this to show the selected option in the language
// selector; the *resolved* locale comes from next-intl's getLocale().
export async function getLocalePreference(): Promise<LocalePreference> {
  const raw = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isPreference(raw) ? raw : "auto";
}
