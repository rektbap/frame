// Mobile Supabase client. Unlike apps/web, which uses the @supabase/ssr cookie
// clients (they depend on Next.js request/response plumbing and don't run in
// React Native), the native app builds its own client from plain
// @supabase/supabase-js with:
//   - a keychain-backed session store (see ./secureStorage),
//   - autoRefreshToken + persistSession so sessions survive app restarts,
//   - detectSessionInUrl: false (there is no browser URL to parse in RN).
//
// Only the public anon key is used here (EXPO_PUBLIC_*). The service-role key
// and GEMINI_API_KEY are server-only and must never reach the client bundle.

// Polyfill the WHATWG URL API that supabase-js relies on; React Native's
// built-in URL is incomplete. Side-effect import, must run before createClient.
import "react-native-url-polyfill/auto";

import { createClient } from "@supabase/supabase-js";

import { env, envStatus } from "@/env";
import { secureStorage } from "./secureStorage";

// Live auth needs both public values. When they're unset (e.g. a fresh checkout
// with no .env.local), we still build a client against harmless placeholders so
// the app boots to the login screen — the auth actions check this flag first and
// surface a clear "not configured" message instead of hitting the network.
export const isSupabaseConfigured =
  envStatus.supabaseUrl && envStatus.supabaseAnonKey;

const url = isSupabaseConfigured ? env.supabaseUrl : "https://placeholder.supabase.co";
const anonKey = isSupabaseConfigured ? env.supabaseAnonKey : "placeholder-anon-key";

export const supabase = createClient(url, anonKey, {
  auth: {
    storage: secureStorage,
    autoRefreshToken: true,
    persistSession: true,
    // No OAuth redirect URL to parse on native; recovery/confirm links are
    // handled via deep links (a later phase), not by the client on boot.
    detectSessionInUrl: false,
  },
});
