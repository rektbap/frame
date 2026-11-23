// Starting analysis — the one cross-boundary seam in the upload flow.
//
// Analysis runs server-side via the deployed Next.js API (`POST /api/analyze`,
// which drives Gemini + the job runner). That route authenticates the request
// with the Supabase SSR session COOKIES (@supabase/ssr `createServerClient`
// reading next/headers cookies). The native app signs in with a bearer token and
// has no such cookies, so it CANNOT authenticate to that route as it stands —
// without a web-side change, every call would 401.
//
// Per the Phase 5 plan this is a decision for the user + the web line, not
// something to work around from mobile: we do NOT modify apps/web, we do NOT
// forge SSR cookies, and we do NOT insert a job row directly (that would not
// trigger Gemini — it would just leave a fake "processing" job). Instead the
// trigger is a clear, honest seam that reports it isn't wired yet, exactly like
// the Phase 4 retry stub. The uploaded roll still lands in the library as
// "Uploaded"; the user starts analysis from the web for now.
//
// TODO(phase5 → web line): once `/api/analyze` (and `/api/jobs/[id]`) accept an
// `Authorization: Bearer <supabase access token>` (validate it with
// `supabase.auth.getUser(token)` or a token-scoped client), replace the body
// below with:
//
//   const res = await fetch(`${env.apiUrl}/api/analyze`, {
//     method: "POST",
//     headers: {
//       "content-type": "application/json",
//       authorization: `Bearer ${accessToken}`,
//     },
//     body: JSON.stringify({ videoId }),
//   });
//
// ...then surface processing state + polling here and reuse it for the rolls-list
// retry action (src/rolls/actions.ts).

export type StartAnalysisResult =
  | { ok: true; jobId: string }
  | { ok: false; reason: "not-wired"; message: string };

// `accessToken` is accepted now so the call site already passes everything the
// wired version will need — only this function body changes when the web route
// learns to accept a bearer token.
export async function startAnalysis(
  _videoId: string,
  _accessToken: string,
): Promise<StartAnalysisResult> {
  return {
    ok: false,
    reason: "not-wired",
    message:
      "Starting analysis from the app isn't available yet — open the roll on the web to run it.",
  };
}
