# MatReplay — native app plan

Turning MatReplay into a native iOS (and Android) app whose core use is uploading a
roll straight from Photos or Files and browsing reviews from the phone.

## Status & updates

**2026-11-19 — synced with the web line (brand kit v2 + Phase 0/1 progress).**
Work landed on `main` since this plan was first written; the native plan is
updated to match.

- **Phase 1 (monorepo) — ✅ done** (PR #1, merged). `apps/web` + `packages/core`
  exist; the web builds/typechecks/lints/runs unchanged.
- **Phase 0 (deploy / job runner) — 🟡 mostly done.** `/api/analyze` now runs the
  job via `after()` + `export const maxDuration = 60` so analysis completes on
  serverless (Vercel `waitUntil`) instead of fire-and-forget. See `DEPLOY.md`.
  Still open: the actual Vercel deploy, and a durable queue for long videos that
  exceed the 60s Hobby ceiling.
- **Brand kit v2 shipped on web — the biggest change for native.** The app is now
  **dark-first / dark-only** (was light-first), the type family is **Inter** (was
  Archivo + IBM Plex), and the accent color is **belt-themed**: `--frame-accent`
  is chosen by the signed-in user's belt (via `data-belt` on the shell), while
  marketing/auth surfaces use a fixed brand purple. The canonical, machine-readable
  source of truth is now **`docs/brand-kit/frame-tokens.json`** (plus the written
  brand kit in `docs/brand-kit/*.md` and brand assets in `apps/web/public/brand/`).
- **`packages/core/src/tokens.ts` re-synced to v2** in this change so the native
  theme reads correct values (dark surfaces, per-belt accents, Inter, radii/space/
  motion from `frame-tokens.json`). Keep it in sync with `frame-tokens.json` going
  forward — that JSON is the source of truth, `tokens.ts` is its typed mirror.

## Locked decisions

- **Framework:** Expo (React Native) — reuses the React/TS/Supabase stack, ships
  iOS + Android from one codebase, native pickers, shared code with the web app.
- **Analysis backend:** reuse the deployed Next.js API (`/api/analyze`,
  `/api/jobs/[id]`) to start; harden the job runner; Supabase Edge Functions is
  the later production option.
- **Repo shape:** monorepo — `apps/web`, `apps/mobile`, `packages/core`.
- **Look & feel:** dark-first, Inter, belt-themed accent — follow the v2 brand kit
  (`docs/brand-kit/`), not the original light theme.

## Reused vs. new

- **Reused (unchanged):** Supabase project, schema, RLS, storage bucket; the
  Gemini analysis pipeline; the deployed Next.js API; and the shared `core`
  package — **design tokens** (`tokens.ts`, mirroring `frame-tokens.json`), **Zod
  schemas** (report, forms, feedback, auth), **constants** (taxonomy, goals,
  belts), and **types**.
  - Note: the Supabase/`@supabase/ssr` clients and the Gemini/job server code are
    **web-only and stay in `apps/web`** (server-only keys, `next/*` deps); they are
    deliberately **not** in `core`. Mobile builds its own Supabase client (plain
    `@supabase/supabase-js` + `expo-secure-store`) and calls the web API over HTTP.
- **New:** the Expo app (auth, rolls, upload, report, settings), native
  upload-from-Photos/Files, React Native versions of the component vocabulary
  (restyled to brand kit v2), and native video playback.

## Target monorepo layout

```
frame/
  apps/
    web/        # the current Next.js app (URLs unchanged)
    mobile/     # new Expo app (expo-router)
  packages/
    core/       # design tokens, zod schemas, constants, types  (client-safe only)
```

Workspace tooling: npm workspaces (already set up in Phase 1).

## Phases (built and reviewed one at a time)

0. **🟡 Deploy the web app (Vercel) + harden the job runner.** Job runner hardened
   (`after()` + `maxDuration`, see `DEPLOY.md`). Remaining: do the Vercel deploy
   (account + env vars), and plan a durable queue for videos longer than ~60s.
1. **✅ Monorepo restructure.** Done — `apps/web` + `packages/core` (tokens,
   schemas, constants, types). Web unchanged.
2. **Expo scaffold.** expo-router navigation; **dark-first theme from the shared
   tokens** (`@frame/core/tokens`, i.e. `frame-tokens.json`); load **Inter**
   (brand kit v2); belt-accent plumbing (a theme/context that swaps the accent
   by the user's belt); env wiring. Metro needs workspace-symlink support like the
   web's `transpilePackages` (core is shipped as TS source).
3. **Auth.** Supabase email+password in RN (session in `expo-secure-store`),
   login / signup / reset, route guards. Auth screens use the fixed purple accent.
4. **Rolls.** List the user's videos with status, polling, pull-to-refresh. The
   shared `VideoRow` type now includes `belt_level` and `gi_type` — surface them
   on the roll cards.
5. **✅ Upload from Photos/Files.** Done (not merged). `expo-image-picker`
   (Photos, videos) + `expo-document-picker` (Files) → shared-rule validation →
   upload to the `rolls` Storage bucket (authed client, RLS, `{user_id}/{id}.{ext}`,
   real progress) → create the `videos` row (RLS-scoped) → trigger analysis.
   - The video-acceptance rule was **lifted into `@frame/core/video`**
     (`isVideoFile` / `videoExtOf` / `titleFromName`, incl. the empty-MIME
     phone-gallery case); mobile uses it. Web still has its own copy —
     **follow-up (web line): de-dupe web onto `@frame/core/video`.**
   - Size cap via `EXPO_PUBLIC_MAX_UPLOAD_MB` (default 50). Mobile does **not**
     compress large clips yet (web does, in-browser) — over-cap clips are rejected
     with guidance. **Follow-up: native client-side compression.**
   - **Analysis trigger is BLOCKED on a web-side change** (not a mobile bug): the
     web `POST /api/analyze` authenticates via SSR session cookies, which the
     native (bearer-token) client doesn't have. Phase 5 does everything up to the
     trigger and leaves it as an honest, clearly-marked seam (`src/lib/analysis.ts`,
     `TODO(phase5)`) — the roll lands as "Uploaded" and the user starts analysis
     from the web. **Decision for the user + web line: make `/api/analyze` (and
     `/api/jobs/[id]`) accept `Authorization: Bearer <access token>`**, then wire
     the trigger and reuse it for the rolls-list retry stub.
6. **Report.** Native video player + tap-to-seek moment timeline + insight cards
   + feedback. Insight/confidence styling follows the v2 tokens.
7. **Settings.** Belt level (one-click, with the accent updating live to match —
   mirror the web's `feat(settings)` behavior), sign out.
8. **Polish + a TestFlight build via EAS.** The old `BracketCorners`/`bracket-reveal`
   motion was dropped on web; the bracket motif now lives as static brand art
   (`public/brand/insight-brackets.svg`). Match the web's current treatment rather
   than reviving the removed animation.

## Prerequisites / risks

- **Apple Developer account ($99/yr)** for TestFlight + the App Store.
- The web app is **not deployed yet** — Phase 0 finishes the Vercel deploy.
- Long videos can exceed the serverless 60s cap — durable queue is the real fix.
- Large video uploads on cellular — resumable upload + size guidance.
- Gemini cost / quota at scale.
- App Store review: privacy policy + the "not a coach" disclaimer.
- **Keep `tokens.ts` ⇄ `frame-tokens.json` in sync** — if the web brand kit changes
  again, re-sync the shared token mirror or the native theme drifts.

## Suggested workflow

This is a large chapter; build it on its **own branch** (likely its own
session) so it doesn't tangle with the web line. Phase 1 is done and Phase 0 is
mostly done; the Vercel deploy and the Apple account are the remaining external
prerequisites. Scaffolding (Phase 2) can start now against the v2 brand kit.
