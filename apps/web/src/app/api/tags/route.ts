import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateTagsForVideo } from "@/lib/gemini/tags";
import { PROMPT_VERSION } from "@/lib/gemini/prompt";
import { TAG_TAXONOMY_VERSION } from "@frame/core/taxonomy/tags";
import { TAGS_ENABLED } from "@/lib/flags";
import { checkAnalysisRateLimit } from "@/lib/jobs/rateLimit";
import { logError } from "@/lib/log";

// User-triggered backfill: generate library tags for one existing completed roll
// without regenerating its coaching report. Synchronous (the client shows a
// spinner); a tag-only pass on a compressed clip fits the 60s ceiling.
export const maxDuration = 60;

const bodySchema = z.object({ videoId: z.uuid() });

export async function POST(request: Request) {
  if (!TAGS_ENABLED) {
    return NextResponse.json({ error: "Tags are not enabled." }, { status: 404 });
  }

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

  // Ownership is enforced by RLS on this (session) client.
  const { data: video } = await supabase
    .from("videos")
    .select("id, storage_path, mime_type, user_id")
    .eq("id", videoId)
    .maybeSingle();
  if (!video) {
    return NextResponse.json({ error: "Video not found." }, { status: 404 });
  }

  const { data: report } = await supabase
    .from("analysis_reports")
    .select("id")
    .eq("video_id", videoId)
    .limit(1)
    .maybeSingle();
  if (!report) {
    return NextResponse.json(
      { error: "Analyze this roll before generating tags." },
      { status: 400 },
    );
  }

  // Idempotent: if tags already exist, don't spend another Gemini call.
  const { data: existing } = await supabase
    .from("roll_tags")
    .select("id")
    .eq("video_id", videoId)
    .limit(1);
  if (existing && existing.length > 0) {
    return NextResponse.json({ alreadyTagged: true });
  }

  // Cost guard: reuse the analysis cooldown + daily cap. Tag passes don't create
  // analysis_jobs, so they advance toward the daily cap only via existing
  // analyses — the cooldown still throttles rapid tagging, and tag writes are
  // idempotent per roll, so total tag spend is bounded by the user's roll count.
  const rl = await checkAnalysisRateLimit(supabase, user.id);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "rate_limited", reason: rl.reason },
      { status: 429, headers: { "retry-after": String(rl.retryAfterSeconds) } },
    );
  }

  const admin = createAdminClient();
  try {
    const { data: blob, error: dlErr } = await admin.storage
      .from("rolls")
      .download(video.storage_path);
    if (dlErr || !blob) {
      throw new Error(dlErr?.message ?? "Could not read the video.");
    }

    const model = process.env.GEMINI_MODEL ?? "gemini-3.5-flash";
    const tags = await generateTagsForVideo({
      bytes: blob,
      mimeType: video.mime_type ?? "video/mp4",
      model,
    });

    // Idempotent replace (no prior report job to attribute to → source_job_id null).
    await admin.from("roll_tags").delete().eq("video_id", videoId);
    if (tags.length > 0) {
      await admin.from("roll_tags").insert(
        tags.map((t) => ({
          video_id: videoId,
          user_id: video.user_id,
          category: t.category,
          slug: t.slug,
          confidence: t.confidence,
          evidence_seconds: t.evidence_seconds,
          evidence_note: t.evidence_note,
          source_job_id: null,
          taxonomy_version: TAG_TAXONOMY_VERSION,
          prompt_version: PROMPT_VERSION,
        })),
      );
    }

    return NextResponse.json({ count: tags.length });
  } catch (err) {
    logError("tags", "tag generation failed", {
      videoId,
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json(
      { error: "Tag generation failed. Please try again." },
      { status: 500 },
    );
  }
}
