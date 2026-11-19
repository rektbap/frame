// Roll actions (retry analysis).
//
// Starting/retrying analysis runs server-side: it needs the Next.js
// `/api/analyze` endpoint (which drives Gemini + the job runner). That endpoint
// currently authenticates via SSR cookies, so wiring the native client to it —
// forwarding the Supabase bearer token and respecting EXPO_PUBLIC_API_URL — is
// backend work that lands with the upload/analysis phase, not here. Inserting a
// job row directly from the client would not trigger processing, so we do not
// fake it. For now retry returns a clear "not wired yet" result and the UI says
// so honestly instead of pretending to start a job.
//
// TODO(phase5): implement against POST ${env.apiUrl}/api/analyze with the
// session access token, then surface processing state + polling here.
export type RetryResult = { ok: true } | { ok: false; message: string };

export async function retryAnalysis(_videoId: string): Promise<RetryResult> {
  return {
    ok: false,
    message:
      "Retry isn't available in the app yet — re-run the analysis from the web for now.",
  };
}
