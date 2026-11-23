import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

// Authenticate an API request by EITHER the existing Supabase SSR session cookie
// (web) OR an `Authorization: Bearer <access token>` header (the native app,
// which has no cookies). Returns a user-scoped Supabase client + the user, or
// null if neither path authenticates.
//
// Both paths use the public anon key under the *user's own* identity, so
// row-level security applies exactly the same way — the bearer path is NOT the
// service role and gains no extra privilege. Purely additive: when no bearer
// header is present the behaviour is identical to the previous cookie-only flow.
export async function authenticateRequest(
  request: Request,
): Promise<{ supabase: SupabaseClient; user: User } | null> {
  // 1. Bearer token (native app). Validate the JWT against Supabase Auth, and
  //    scope the client to it so PostgREST/RLS treat the caller as that user.
  const authHeader = request.headers.get("authorization");
  const bearer = authHeader?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
  if (bearer) {
    const supabase = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        global: { headers: { Authorization: `Bearer ${bearer}` } },
        auth: { persistSession: false, autoRefreshToken: false },
      },
    );
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(bearer);
    if (error || !user) return null;
    return { supabase, user };
  }

  // 2. Cookie session (web) — unchanged.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  return { supabase, user };
}
