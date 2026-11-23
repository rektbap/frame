import type { SupabaseClient } from "@supabase/supabase-js";

// Per-user analysis rate limiting to protect the Gemini budget in a public beta.
// Counted from the user's own analysis_jobs (RLS-scoped — no extra trust needed).
// Both limits are env-configurable; set ANALYSIS_DAILY_CAP=0 to disable entirely.
//
// This is deliberately simple (one indexed count query). A durable token-bucket
// in KV/Redis is the right answer at scale, but a daily cap + short cooldown
// covers the real beta risks: a retry loop or abuse running up the bill.
const DAILY_CAP = Number(process.env.ANALYSIS_DAILY_CAP ?? "30");
const COOLDOWN_SECONDS = Number(process.env.ANALYSIS_COOLDOWN_SECONDS ?? "8");
const DAY_MS = 24 * 60 * 60 * 1000;

export type RateLimitResult =
  | { ok: true }
  | { ok: false; reason: "cooldown" | "daily"; retryAfterSeconds: number };

export async function checkAnalysisRateLimit(
  supabase: SupabaseClient,
  userId: string,
): Promise<RateLimitResult> {
  if (!Number.isFinite(DAILY_CAP) || DAILY_CAP <= 0) return { ok: true };

  const now = Date.now();
  const since = new Date(now - DAY_MS).toISOString();

  // One query: exact count of the last 24h of jobs + the most recent start time.
  // `count` reflects all matching rows; `limit(1)` only trims the returned data.
  const { count, data } = await supabase
    .from("analysis_jobs")
    .select("started_at", { count: "exact" })
    .eq("user_id", userId)
    .gte("started_at", since)
    .order("started_at", { ascending: false })
    .limit(1);

  const recent = (data?.[0]?.started_at as string | undefined) ?? null;
  if (recent) {
    const elapsed = (now - new Date(recent).getTime()) / 1000;
    if (elapsed < COOLDOWN_SECONDS) {
      return {
        ok: false,
        reason: "cooldown",
        retryAfterSeconds: Math.max(1, Math.ceil(COOLDOWN_SECONDS - elapsed)),
      };
    }
  }

  if ((count ?? 0) >= DAILY_CAP) {
    return { ok: false, reason: "daily", retryAfterSeconds: 3600 };
  }

  return { ok: true };
}
