import { createAdminClient } from "@/lib/supabase/admin";
import { analyzeVideo } from "@/lib/gemini/analyze";

// Orchestrates one analysis run in the background (not awaited by the route).
// Phase 6: download the video, run the Gemini pipeline, and store the raw model
// output on the job so it is inspectable. Phase 7 adds JSON validation, a repair
// pass, and persistence into analysis_reports / report_insights.
//
// Contract: ALWAYS end the job in "completed" or "failed" — never leave it
// "processing". Uses the service-role client (no user session here).
export async function runAnalysis(jobId: string, videoId: string): Promise<void> {
  const admin = createAdminClient();
  const startedAt = Date.now();

  try {
    const { data: video, error: videoErr } = await admin
      .from("videos")
      .select(
        "storage_path, mime_type, analysis_goal, belt_level, gi_type, starting_position",
      )
      .eq("id", videoId)
      .single();
    if (videoErr || !video) {
      throw new Error(videoErr?.message ?? "Video not found.");
    }

    const { data: blob, error: downloadErr } = await admin.storage
      .from("rolls")
      .download(video.storage_path);
    if (downloadErr || !blob) {
      throw new Error(downloadErr?.message ?? "Could not download the video.");
    }

    const model = process.env.GEMINI_MODEL ?? "gemini-3.5-flash";
    const rawResponse = await analyzeVideo({
      bytes: blob,
      mimeType: video.mime_type ?? "video/mp4",
      model,
      goal: video.analysis_goal,
      beltLevel: video.belt_level,
      giType: video.gi_type,
      startingPosition: video.starting_position,
    });

    await admin
      .from("analysis_jobs")
      .update({
        status: "completed",
        raw_response: rawResponse,
        completed_at: new Date().toISOString(),
        processing_ms: Date.now() - startedAt,
      })
      .eq("id", jobId);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Analysis failed.";
    await admin
      .from("analysis_jobs")
      .update({
        status: "failed",
        error_message: message,
        completed_at: new Date().toISOString(),
        processing_ms: Date.now() - startedAt,
      })
      .eq("id", jobId);
  }
}
