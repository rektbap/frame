"use server";

import { redirect } from "next/navigation";
import { headers, cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import {
  credentialsSchema,
  emailSchema,
  resetPasswordSchema,
} from "@frame/core/schema/auth";
import { LOCALE_COOKIE, isPreference } from "@frame/core/i18n/locale";
import { LOCALES_ENABLED } from "@/lib/flags";

// On sign-in, the owner's saved profile preference is authoritative and takes
// priority over any guest cookie left in this browser — mirror it into the
// locale cookie (the render source) so it applies on the next render and across
// devices. No-op when the French exposure flag is off.
async function reconcileLocaleFromProfile(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
): Promise<void> {
  if (!LOCALES_ENABLED) return;
  const { data: profile } = await supabase
    .from("profiles")
    .select("language_preference")
    .eq("id", userId)
    .maybeSingle();
  const pref = (profile as { language_preference?: string } | null)
    ?.language_preference;
  if (isPreference(pref)) {
    const cookieStore = await cookies();
    cookieStore.set(LOCALE_COOKIE, pref, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
  }
}

// `error` is a stable, locale-neutral CODE (a key in the client's `authError`
// catalog), never a user-facing string — the forms translate it. null = no error.
export type AuthState = { error: string | null };
export type ResetRequestState = { error: string | null; sent: boolean };

// Map a Supabase auth error to one of our stable codes. We never surface the
// raw provider message (it leaks internals and isn't localized).
function mapAuthError(error: { code?: string | null; message?: string }): string {
  const code = (error.code ?? "").toLowerCase();
  const msg = (error.message ?? "").toLowerCase();
  const has = (s: string) => code.includes(s) || msg.includes(s);
  if (has("invalid_credentials") || has("invalid login")) return "invalidCredentials";
  if (has("already") && (has("registered") || has("exists"))) return "emailInUse";
  if (has("user_already_exists")) return "emailInUse";
  if (has("weak_password") || has("password should") || has("at least"))
    return "weakPassword";
  if (has("rate") || has("over_") || has("too many")) return "rateLimited";
  if (has("email") && has("invalid")) return "invalidEmail";
  return "generic";
}

function parseCredentials(formData: FormData) {
  return credentialsSchema.safeParse({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
}

// Which field a credentials/email validation failure is about.
function firstIssuePath(issues: { path: PropertyKey[] }[]): string {
  return String(issues[0]?.path?.[0] ?? "");
}

export async function signIn(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = parseCredentials(formData);
  if (!parsed.success) {
    const field = firstIssuePath(parsed.error.issues);
    return { error: field === "email" ? "invalidEmail" : "invalidCredentials" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return { error: mapAuthError(error) };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) await reconcileLocaleFromProfile(supabase, user.id);

  redirect("/dashboard");
}

export async function signUp(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = parseCredentials(formData);
  if (!parsed.success) {
    const field = firstIssuePath(parsed.error.issues);
    return { error: field === "email" ? "invalidEmail" : "weakPassword" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp(parsed.data);
  if (error) {
    return { error: mapAuthError(error) };
  }

  // With email confirmation disabled, signUp returns a session immediately.
  redirect("/dashboard");
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function requestPasswordReset(
  _prev: ResetRequestState,
  formData: FormData,
): Promise<ResetRequestState> {
  const parsed = emailSchema.safeParse({
    email: String(formData.get("email") ?? ""),
  });
  if (!parsed.success) {
    return { error: "invalidEmail", sent: false };
  }

  // Build an absolute redirect back to our callback, which exchanges the code
  // for a recovery session and forwards the user to the set-password page.
  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") ?? hdrs.get("host") ?? "localhost:3000";
  const proto = hdrs.get("x-forwarded-proto") ?? "http";
  const redirectTo = `${proto}://${host}/auth/callback?next=${encodeURIComponent(
    "/reset-password",
  )}`;

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(
    parsed.data.email,
    { redirectTo },
  );
  // Note: a non-existent email does not error (Supabase avoids leaking which
  // addresses are registered), so we always report the same success state.
  if (error) {
    return { error: "generic", sent: false };
  }

  return { error: null, sent: true };
}

export async function updatePassword(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = resetPasswordSchema.safeParse({
    password: String(formData.get("password") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  });
  if (!parsed.success) {
    const field = firstIssuePath(parsed.error.issues);
    return { error: field === "confirmPassword" ? "passwordsNoMatch" : "weakPassword" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "resetLinkExpired" };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });
  if (error) {
    return { error: mapAuthError(error) };
  }

  redirect("/dashboard");
}
