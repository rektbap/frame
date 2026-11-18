import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { runAnalysis } from "@/lib/jobs/runAnalysis";
import { PROMPT_VERSION } from "@/lib/gemini/prompt";

const bodySchema = z.object({ videoId: z.uuid() });

// POST /api/analyze — create an analysis job for a video and kick off the
// background run. Returns the job id immediately; the client polls for status.
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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
    return NextResponse.json({ error: videoErr.message }, { status: 500 });
  }
  if (!video) {
    return NextResponse.json({ error: "Video not found." }, { status: 404 });
  }

  // One active job per video: reuse an in-flight job instead of duplicating.
  const { data: activeRows } = await supabase
    .from("analysis_jobs")
    .select("id")
    .eq("video_id", videoId)
    .eq("status", "processing")
    .limit(1);
  const active = activeRows?.[0];
  if (active) {
    return NextResponse.json({ jobId: active.id, status: "processing" });
  }

  const model = process.env.GEMINI_MODEL ?? "gemini-3.5-flash";
  const { data: job, error: jobErr } = await supabase
    .from("analysis_jobs")
    .insert({
      video_id: videoId,
      user_id: user.id,
      status: "processing",
      prompt_version: PROMPT_VERSION,
      model_name: model,
    })
    .select("id")
    .single();
  if (jobErr || !job) {
    return NextResponse.json(
      { error: jobErr?.message ?? "Could not start analysis." },
      { status: 500 },
    );
  }

  // Fire-and-forget. runAnalysis catches its own errors and always ends the job
  // in completed/failed. (On serverless this needs a queue later — see README.)
  void runAnalysis(job.id, videoId);

  return NextResponse.json({ jobId: job.id, status: "processing" });
}
