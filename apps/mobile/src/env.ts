// Public runtime config for the mobile app, read through expo-constants from the
// `extra` block populated in app.config.ts (which in turn reads EXPO_PUBLIC_*).
//
// These are the mobile equivalents of web's NEXT_PUBLIC_* values. They are NOT
// secret. Server-only keys (SUPABASE_SERVICE_ROLE_KEY, GEMINI_API_KEY) live in
// apps/web and must never be referenced here.
//
// Nothing consumes these yet — Phase 3 (auth) builds the mobile Supabase client
// and Phase 4+ calls the deployed API. This is the wiring, in place early.
import Constants from "expo-constants";

type Extra = {
  apiUrl?: string | null;
  supabaseUrl?: string | null;
  supabaseAnonKey?: string | null;
  maxUploadMb?: string | null;
};

const extra = (Constants.expoConfig?.extra ?? {}) as Extra;

// Only a non-empty string counts as a value. (Expo can serialize an unset extra
// field as {}, which is truthy — so guard on the type, not just existence.)
function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

// A positive integer from a string env value, else the fallback. Mirrors the
// web's `Number(process.env.NEXT_PUBLIC_MAX_UPLOAD_MB ?? "50")` with a guard
// against a blank/garbage value quietly disabling the cap.
function posIntOr(value: unknown, fallback: number): number {
  const n = Number(str(value));
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}

export const env = {
  apiUrl: str(extra.apiUrl),
  supabaseUrl: str(extra.supabaseUrl),
  supabaseAnonKey: str(extra.supabaseAnonKey),
  // Default 50 MB — the free-tier 'rolls' bucket ceiling.
  maxUploadMb: posIntOr(extra.maxUploadMb, 50),
} as const;

// True once a value is present — handy for surfacing config state without
// printing the values themselves.
export const envStatus = {
  apiUrl: Boolean(env.apiUrl),
  supabaseUrl: Boolean(env.supabaseUrl),
  supabaseAnonKey: Boolean(env.supabaseAnonKey),
} as const;
