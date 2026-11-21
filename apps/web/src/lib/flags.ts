// Feature flags.
//
// NEXT_PUBLIC_ so the one value is available to both server (tag extraction +
// persistence) and client (tag UI). Next inlines it at build time, so flipping
// it takes a redeploy — that redeploy is the intended, clean on/off switch for
// the entire roll-tags library: off = the app behaves exactly as before.
// Note: a cache-reused redeploy can keep the old inlined value; a fresh build
// (new commit or "Redeploy" with build cache off) re-bakes it.
export const TAGS_ENABLED = process.env.NEXT_PUBLIC_TAGS_ENABLED === "true";
