"use server";

import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import {
  LOCALE_COOKIE,
  isPreference,
  type LocalePreference,
} from "@frame/core/i18n/locale";

const ONE_YEAR = 60 * 60 * 24 * 365;

// Persist the visitor's language choice (auto | en | fr): always to the SameSite
// cookie (the per-request render source, so a switch takes effect immediately on
// the next render), and for signed-in users to their owner-protected profile too
// — the durable, cross-device store. RLS (profiles_update_own) enforces that a
// user can only change their own row; the profile write is best-effort (the
// column exists once migration 0005 is applied) and never blocks the cookie.
export async function setLocalePreference(
  pref: LocalePreference,
): Promise<{ ok: boolean }> {
  if (!isPreference(pref)) return { ok: false };

  const cookieStore = await cookies();
  cookieStore.set(LOCALE_COOKIE, pref, {
    path: "/",
    maxAge: ONE_YEAR,
    sameSite: "lax",
  });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    await supabase
      .from("profiles")
      .update({ language_preference: pref })
      .eq("id", user.id);
  }
  return { ok: true };
}
