import { createClient as createSupabaseClient } from "@supabase/supabase-js";

// Service-role Supabase client. SERVER-ONLY — never import this from a client
// component. It bypasses Row Level Security and is used for background analysis
// writes (downloading videos, persisting reports) where there is no user session.
export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
}
