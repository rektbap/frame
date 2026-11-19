// Thin auth actions over the mobile Supabase client. Input is validated with the
// SHARED Zod schemas from @frame/core (same rules the web uses) before any
// network call; the screens use fieldErrors() to show per-field messages, and
// the returned { error } carries a form-level message (Supabase or config).
import {
  credentialsSchema,
  emailSchema,
} from "@frame/core/schema/auth";
import type { ZodError } from "zod";

import { supabase, isSupabaseConfigured } from "@/lib/supabase";

export type AuthResult = { error: string | null };

const NOT_CONFIGURED =
  "Sign-in isn't available yet: set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY, then restart the app.";

// Map a Zod error to { field: message } for inline display. Only the first issue
// per field is kept (that's all a single input shows).
export function fieldErrors(error: ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<AuthResult> {
  const parsed = credentialsSchema.safeParse({ email, password });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED };

  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  return { error: error?.message ?? null };
}

export async function signUpWithEmail(
  email: string,
  password: string,
): Promise<AuthResult> {
  const parsed = credentialsSchema.safeParse({ email, password });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED };

  const { error } = await supabase.auth.signUp(parsed.data);
  return { error: error?.message ?? null };
}

export async function sendPasswordReset(email: string): Promise<AuthResult> {
  const parsed = emailSchema.safeParse({ email });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }
  if (!isSupabaseConfigured) return { error: NOT_CONFIGURED };

  // No redirectTo yet: completing the reset (setting a new password from the
  // emailed link) needs deep-link handling, which is a later phase. This sends
  // the email; the link currently resolves on the web app.
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email);
  return { error: error?.message ?? null };
}
