import type { createClient } from "@/lib/supabase/server";

// An analysis job runs inside a Vercel function capped at 60s (see api/analyze).
// If the video takes longer, the function is killed mid-run and runAnalysis never
// reaches its catch to mark the job failed — so the row would sit in "processing"
// forever and the dashboard would spin on it with no way out. We treat such a job
// as failed on the next read (poll, dashboard load, or retry), which surfaces the
// existing error + retry UI instead of an infinite spinner.
//
// STALE_JOB_MS sits comfortably above the 60s ceiling (plus insert/cold-start
// overhead), so a job that's legitimately still running is never failed early.
export const STALE_JOB_MS = 2 * 60 * 1000;

export const STALE_JOB_MESSAGE =
  "Analysis timed out before it finished — the round was likely too long to review in one pass. Try a shorter clip, or retry.";

type ServerClient = Awaited<ReturnType<typeof createClient>>;

export function isStaleProcessing(
  status: string,
  startedAt: string | null | undefined,
): boolean {
  if (status !== "processing" || !startedAt) return false;
  const started = new Date(startedAt).getTime();
  if (!Number.isFinite(started)) return false;
  return Date.now() - started > STALE_JOB_MS;
}

// Flip a stale processing job to failed. Returns true when it did, so callers can
// treat the job as failed. The update is guarded on the row still being
// "processing", so it can never clobber a real completion that lands first.
// RLS: the caller's client must own the job (users may update their own jobs).
export async function failIfStale(
  client: ServerClient,
  job: { id: string; status: string; started_at: string | null },
): Promise<boolean> {
  if (!isStaleProcessing(job.status, job.started_at)) return false;
  await client
    .from("analysis_jobs")
    .update({
      status: "failed",
      error_message: STALE_JOB_MESSAGE,
      completed_at: new Date().toISOString(),
    })
    .eq("id", job.id)
    .eq("status", "processing");
  return true;
}
