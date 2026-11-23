import { NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/auth/apiAuth";
import { failIfStale, STALE_JOB_MESSAGE } from "@/lib/jobs/stale";

// GET /api/jobs/[id] — poll a job's status. RLS ensures a user only ever reads
// their own jobs; anything else comes back as not found.
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  // Cookie session (web) or Bearer token (native app). RLS applies either way.
  const auth = await authenticateRequest(request);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { supabase } = auth;

  const { data: job, error } = await supabase
    .from("analysis_jobs")
    .select("id, status, error_message, video_id, started_at")
    .eq("id", id)
    .maybeSingle();
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!job) {
    return NextResponse.json({ error: "Job not found." }, { status: 404 });
  }

  // A job still "processing" long past the 60s function ceiling was killed
  // mid-run; fail it now so the poller shows retry instead of spinning forever.
  if (await failIfStale(supabase, job)) {
    return NextResponse.json({
      id: job.id,
      status: "failed",
      error_message: STALE_JOB_MESSAGE,
      video_id: job.video_id,
    });
  }

  return NextResponse.json({
    id: job.id,
    status: job.status,
    error_message: job.error_message,
    video_id: job.video_id,
  });
}
