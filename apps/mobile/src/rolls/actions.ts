// Roll actions (retry analysis).
//
// Retrying analysis re-runs the deployed `POST /api/analyze` endpoint (which
// drives Gemini + the job runner). That route now accepts the Supabase bearer
// token, so the native app can call it directly — we forward the current
// session's access token. A fresh "processing" job is created; the rolls list
// polls it to completion (pull to refresh to pick up the new status right away).
import { supabase } from "@/lib/supabase";
import { startAnalysis } from "@/lib/analysis";

export type RetryResult = { ok: true } | { ok: false; message: string };

export async function retryAnalysis(videoId: string): Promise<RetryResult> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) {
    return {
      ok: false,
      message: "You're signed out. Sign in again to retry analysis.",
    };
  }

  const started = await startAnalysis(videoId, session.access_token);
  if (!started.ok) {
    return { ok: false, message: started.message };
  }
  return { ok: true };
}
