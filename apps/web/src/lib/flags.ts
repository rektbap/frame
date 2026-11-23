// Feature flags.
//
// NEXT_PUBLIC_ so the one value is available to both server (tag extraction +
// persistence) and client (tag UI). Next inlines it at build time, so flipping
// it takes a redeploy — that redeploy is the intended, clean on/off switch for
// the entire roll-tags library: off = the app behaves exactly as before.
// Note: a cache-reused redeploy can keep the old inlined value; a fresh build
// (new commit or "Redeploy" with build cache off) re-bakes it.
export const TAGS_ENABLED = process.env.NEXT_PUBLIC_TAGS_ENABLED === "true";

// Library editing: user tag corrections (hide/add) + AI/editable roll titles.
// Default off; when off the app shows raw AI tags and no title generation/UI,
// exactly as before. Gating + rollback work like TAGS_ENABLED (see note above).
export const LIBRARY_EDITING =
  process.env.NEXT_PUBLIC_LIBRARY_EDITING === "true";

// Touched 2026-11-22 to force a clean Vercel build that re-inlines
// NEXT_PUBLIC_LIBRARY_EDITING after enabling it in the project env.

// French localization exposure. Default off: the app resolves to English only,
// the language selector is hidden, and no report translations are requested —
// so the next-intl refactor ships invisibly (English) and French turns on with
// a single env flip + fresh build, exactly like TAGS_ENABLED / LIBRARY_EDITING.
export const LOCALES_ENABLED = process.env.NEXT_PUBLIC_LOCALES_ENABLED === "true";

// Athlete identification: let the uploader point at which grappler they are (tap
// a paused frame / describe / general-only) so AI coaching is attributed to the
// right person. Default off; when off there is no identity UI on upload or the
// roll page, the analysis prompt and PROMPT_VERSION are unchanged, and the
// additive 0006 columns/table stay unused — the app behaves exactly as before.
// Gating + rollback work like TAGS_ENABLED (see note above).
export const ATHLETE_ID_ENABLED = process.env.NEXT_PUBLIC_ATHLETE_ID === "true";
