import type { ExpoConfig } from "expo/config";

// Dynamic Expo config so public env can be surfaced through `extra` and read
// back with expo-constants (see src/env.ts). Only EXPO_PUBLIC_* values belong
// here — they are inlined into the client bundle. Server-only secrets
// (SUPABASE_SERVICE_ROLE_KEY, GEMINI_API_KEY) stay in apps/web and must never
// appear in the mobile app.
const config: ExpoConfig = {
  name: "MatReplay",
  slug: "frame",
  scheme: "frame",
  version: "0.1.0",
  orientation: "portrait",
  // Dark-only app (brand kit v2).
  userInterfaceStyle: "dark",
  ios: {
    supportsTablet: true,
    // Placeholder bundle id; finalized in Phase 8 (EAS/TestFlight).
    bundleIdentifier: "com.frame.mobile",
  },
  android: {
    package: "com.frame.mobile",
  },
  plugins: ["expo-router", "expo-font"],
  extra: {
    // Empty-string default (not null) — Expo serializes null extra values into
    // {}, which would read as "present". An empty string reads as unset.
    apiUrl: process.env.EXPO_PUBLIC_API_URL ?? "",
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? "",
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "",
    // Upload size cap in MB (mirrors web's NEXT_PUBLIC_MAX_UPLOAD_MB). The 'rolls'
    // Storage bucket is capped at 50 MB on the free tier; keep this in step.
    maxUploadMb: process.env.EXPO_PUBLIC_MAX_UPLOAD_MB ?? "",
  },
};

export default config;
