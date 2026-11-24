import { NextResponse, after } from "next/server";
import { z } from "zod";
import { authenticateRequest } from "@/lib/auth/apiAuth";
import { runAnalysis } from "@/lib/jobs/runAnalysis";
import { failIfStale } from "@/lib/jobs/stale";
import { PROMPT_VERSION } from "@/lib/gemini/prompt";
import { ATHLETE_ID_ENABLED } from "@/lib/flags";
import { checkAnalysisRateLimit } from "@/lib/jobs/rateLimit";
import { isMissingColumnError } from "@/lib/db";
import { logError, logWarn } from "@/lib/log";

const bodySchema = z.object({ videoId: z.uuid() });

// Keep the function alive long enough for a short roll to finish analysis on
// serverless. 60s is the Vercel Hobby ceiling; long videos may still time out.
export const maxDuration = 60;

// POST /api/analyze — create an analysis job for a video and kick off the
// background run. Returns the job id immediately; the client polls for status.
export async function POST(request: Request) {
  // Cookie session (web) or Bearer token (native app). RLS applies either way.
  const auth = await authenticateRequest(request);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { supabase, user } = auth;

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "A valid videoId is required." },
      { status: 400 },
    );
  }
  const { videoId } = parsed.data;

  // Confirm the video exists and belongs to this user (RLS enforces this too).
  const { data: video, error: videoErr } = await supabase
    .from("videos")
    .select("id")
    .eq("id", videoId)
    .maybeSingle();
  if (videoErr) {
    logError("analyze", "video lookup failed", {
      videoId,
      error: videoErr.message,
    });
    return NextResponse.json({ error: videoErr.message }, { status: 500 });
  }
  if (!video) {
    return NextResponse.json({ error: "Video not found." }, { status: 404 });
  }

  // One active job per video: reuse a genuinely in-flight job instead of
  // duplicating. A job stuck in "processing" past the 60s ceiling was killed
  // mid-run — fail it and fall through to start a fresh one, so Retry works.
  const { data: activeRows } = await supabase
    .from("analysis_jobs")
    .select("id, status, started_at")
    .eq("video_id", videoId)
    .eq("status", "processing")
    .limit(1);
  const active = activeRows?.[0];
  if (active && !(await failIfStale(supabase, active))) {
    return NextResponse.json({ jobId: active.id, status: "processing" });
  }

  // Cost/abuse guard: per-user daily cap + short cooldown. Reusing an in-flight
  // job above is exempt — it starts no new Gemini call.
  const rl = await checkAnalysisRateLimit(supabase, user.id);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "rate_limited", reason: rl.reason },
      { status: 429, headers: { "retry-after": String(rl.retryAfterSeconds) } },
    );
  }

  // Snapshot the athlete-identity selection onto the job (flag-gated). This frozen
  // copy is what runAnalysis analyzes against, and identity_version is compared to
  // the roll's current version at display time to derive staleness.
  let identityVersion: number | null = null;
  let identitySnapshot: Record<string, unknown> | null = null;
  if (ATHLETE_ID_ENABLED) {
    const { data: identity } = await supabase
      .from("roll_athlete_identity")
      .select(
        "version, mode, anchor_seconds, anchor_x_norm, anchor_y_norm, description, reference_frame_path",
      )
      .eq("video_id", videoId)
      .maybeSingle();
    if (identity) {
      identityVersion = identity.version;
      identitySnapshot = identity;
    }
  }

  const model = process.env.GEMINI_MODEL ?? "gemini-3.5-flash";
  const baseJob = {
    video_id: videoId,
    user_id: user.id,
    status: "processing",
    prompt_version: PROMPT_VERSION,
    model_name: model,
  };
  let { data: job, error: jobErr } = await supabase
    .from("analysis_jobs")
    .insert({
      ...baseJob,
      ...(ATHLETE_ID_ENABLED
        ? {
            identity_version: identityVersion,
            identity_snapshot: identitySnapshot,
          }
        : {}),
    })
    .select("id")
    .single();

  // If the 0006 identity columns aren't visible yet (stale schema cache right
  // after a migration), retry without them so analysis still starts — the job
  // just won't carry an identity snapshot. The failed insert created no row.
  if (jobErr && ATHLETE_ID_ENABLED && isMissingColumnError(jobErr)) {
    logWarn("analyze", "identity columns not visible; retrying job insert without them", {
      videoId,
      error: jobErr.message,
    });
    ({ data: job, error: jobErr } = await supabase
      .from("analysis_jobs")
      .insert(baseJob)
      .select("id")
      .single());
  }
  if (jobErr || !job) {
    logError("analyze", "could not create analysis job", {
      videoId,
      error: jobErr?.message,
    });
    return NextResponse.json(
      { error: jobErr?.message ?? "Could not start analysis." },
      { status: 500 },
    );
  }

  // Run after the response flushes. `after()` keeps the serverless function
  // alive (via waitUntil on Vercel) until runAnalysis finishes or maxDuration
  // is hit, so the job actually completes in production. runAnalysis catches
  // its own errors and always ends the job in completed/failed. A durable queue
  // is the right long-term answer for longer videos — see README.
  after(() => runAnalysis(job.id, videoId));

  return NextResponse.json({ jobId: job.id, status: "processing" });
}
