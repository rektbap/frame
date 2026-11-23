// Client-side helpers for the analysis job API. Used by the upload form (to
// auto-start analysis) and the dashboard (Analyze / Retry + status polling).
//
// `error` is a stable code the UI translates ("start" | "tags" | "network"),
// never a user-facing string — the API's own messages aren't localized.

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
      return { error: res.status === 429 ? "rateLimited" : "start" };
    }
    return { jobId: data.jobId, status: data.status };
  } catch {
    return { error: "network" };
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
      return { error: "status" };
    }
    return data;
  } catch {
    return { error: "network" };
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
      return { error: res.status === 429 ? "rateLimited" : "tags" };
    }
    return data;
  } catch {
    return { error: "network" };
  }
}
