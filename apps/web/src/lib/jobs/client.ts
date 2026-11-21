// Client-side helpers for the analysis job API. Used by the upload form (to
// auto-start analysis) and the dashboard (Analyze / Retry + status polling).

export type StartResult =
  | { jobId: string; status: string }
  | { error: string };

export async function startAnalysis(videoId: string): Promise<StartResult> {
  try {
    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ videoId }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { error: data?.error ?? "Could not start analysis." };
    }
    return { jobId: data.jobId, status: data.status };
  } catch {
    return { error: "Network error while starting analysis." };
  }
}

export type JobResult =
  | { id: string; status: string; error_message: string | null; video_id: string }
  | { error: string };

export async function getJob(jobId: string): Promise<JobResult> {
  try {
    const res = await fetch(`/api/jobs/${jobId}`, { cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { error: data?.error ?? "Could not fetch job status." };
    }
    return data;
  } catch {
    return { error: "Network error while checking status." };
  }
}

export type GenerateTagsResult =
  | { count: number }
  | { alreadyTagged: true }
  | { error: string };

// Backfill library tags for an existing completed roll (server runs a tag-only
// Gemini pass on the original video; the coaching report is untouched).
export async function generateTags(
  videoId: string,
): Promise<GenerateTagsResult> {
  try {
    const res = await fetch("/api/tags", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ videoId }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { error: data?.error ?? "Could not generate tags." };
    }
    return data;
  } catch {
    return { error: "Network error while generating tags." };
  }
}
