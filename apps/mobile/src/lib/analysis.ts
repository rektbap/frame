// Start analysis for a roll via the deployed web API.
//
// `POST /api/analyze` now authenticates with EITHER the web SSR session cookie OR
// an `Authorization: Bearer <supabase access token>` header (validated with
// supabase.auth.getUser(token), scoped to the user's RLS with the anon key). The
// native app has no cookies, so it sends the bearer token from the current
// Supabase session. The route creates the analysis job and kicks off the Gemini
// run, returning { jobId, status } immediately; the rolls list then polls status.
//
// Base URL comes from EXPO_PUBLIC_API_URL (env.apiUrl) — the same value the rest
// of the app already uses; we do not introduce a second API-URL env.
import { env } from "@/env";

export type StartAnalysisResult =
  | { ok: true; jobId: string; status: string }
  | {
      ok: false;
      reason: "not-configured" | "unauthorized" | "failed";
      message: string;
    };

export async function startAnalysis(
  videoId: string,
  accessToken: string,
): Promise<StartAnalysisResult> {
  if (!env.apiUrl) {
    return {
      ok: false,
      reason: "not-configured",
      message:
        "Set EXPO_PUBLIC_API_URL (the deployed web API) in apps/mobile/.env.local to start analysis from the app.",
    };
  }

  const endpoint = `${env.apiUrl.replace(/\/$/, "")}/api/analyze`;

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ videoId }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      jobId?: string;
      status?: string;
      error?: string;
    };

    if (!res.ok) {
      if (res.status === 401) {
        return {
          ok: false,
          reason: "unauthorized",
          message: "Your session expired. Sign in again to start analysis.",
        };
      }
      return {
        ok: false,
        reason: "failed",
        message:
          data.error ?? `Couldn't start analysis (HTTP ${res.status}). Try again.`,
      };
    }

    if (!data.jobId) {
      return {
        ok: false,
        reason: "failed",
        message: "Analysis didn't start. Try again from your rolls.",
      };
    }

    return { ok: true, jobId: data.jobId, status: data.status ?? "processing" };
  } catch {
    return {
      ok: false,
      reason: "failed",
      message:
        "Network error starting analysis. Check your connection and try again from your rolls.",
    };
  }
}
