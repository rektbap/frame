import { createAdminClient } from "@/lib/supabase/admin";

// STUB (Phase 5). Simulates the analysis pipeline so the job state machine and
// client polling can be tested end-to-end before Gemini is wired in. Phase 6
// replaces the body with the real pipeline (service-role download → Files API →
// generateContent → validate → persist report + insights).
//
// Contract: runs in the background (not awaited by the route) and ALWAYS ends
// the job in "completed" or "failed" — it must never leave a job "processing".
// Uses the service-role client because there is no user session here.
export async function runAnalysis(jobId: string, videoId: string): Promise<void> {
  const admin = createAdminClient();
  const startedAt = Date.now();

  try {
    // Simulate model latency so the UI shows a real processing → done transition.
    await new Promise((resolve) => setTimeout(resolve, 4000));

    // Dev-only affordance: naming an upload with "fail" exercises the failure
    // path (removed in Phase 6 when real errors can occur).
    const { data: video } = await admin
      .from("videos")
      .select("title")
      .eq("id", videoId)
      .maybeSingle();
    if (video?.title?.toLowerCase().includes("fail")) {
      throw new Error('Simulated failure (the title contains "fail").');
    }

    await admin
      .from("analysis_jobs")
      .update({
        status: "completed",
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
