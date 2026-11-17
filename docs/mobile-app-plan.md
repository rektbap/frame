# Frame — native app plan

Turning Frame into a native iOS (and Android) app whose core use is uploading a
roll straight from Photos or Files and browsing reviews from the phone.

## Locked decisions

- **Framework:** Expo (React Native) — reuses the React/TS/Supabase stack, ships
  iOS + Android from one codebase, native pickers, shared code with the web app.
- **Analysis backend:** reuse the deployed Next.js API (`/api/analyze`,
  `/api/jobs/[id]`) to start; harden the job runner; Supabase Edge Functions is
  the later production option.
- **Repo shape:** monorepo — `apps/web`, `apps/mobile`, `packages/core`.

## Reused vs. new

- **Reused (unchanged):** Supabase project, schema, RLS, storage bucket; the
  Gemini analysis pipeline; and a shared `core` package — design tokens, Zod
  schemas (report, forms, feedback), constants (taxonomy, goals, belts), types,
  and the Supabase + API clients.
- **New:** the Expo app (auth, rolls, upload, report, settings), native
  upload-from-Photos/Files, React Native versions of the component vocabulary,
  and native video playback.

## Target monorepo layout

```
frame/
  apps/
    web/        # the current Next.js app, moved here (URLs unchanged)
    mobile/     # new Expo app (expo-router)
  packages/
    core/       # tokens, zod schemas, constants, types, supabase + api clients
```

Workspace tooling: npm/pnpm workspaces (optionally Turborepo).

## Phases (built and reviewed one at a time)

0. **Deploy the web app (Vercel) + harden the job runner.** Gives the app a live
   backend. Needs the Vercel account + the env vars. Address fire-and-forget
   reliability (Vercel `waitUntil` or a queue).
1. **Monorepo restructure.** Move web into `apps/web`; extract `packages/core`
   (tokens, schemas, constants, types, clients). Web keeps working. Code-only.
2. **Expo scaffold.** expo-router navigation, theme from the shared tokens, the
   Archivo / IBM Plex fonts, env wiring.
3. **Auth.** Supabase email+password in RN (session in `expo-secure-store`),
   login / signup / reset, route guards.
4. **Rolls.** List the user's videos with status, polling, pull-to-refresh.
5. **Upload from Photos/Files.** `expo-image-picker` (Photos, videos) +
   `expo-document-picker` (Files) → size validation → resumable upload to
   storage → create `videos` row → auto-start analysis.
6. **Report.** Native video player + tap-to-seek moment timeline + insight cards
   + feedback.
7. **Settings.** Belt level, sign out.
8. **Polish + the bracket motif in RN + a TestFlight build via EAS.**

## Prerequisites / risks

- **Apple Developer account ($99/yr)** for TestFlight + the App Store.
- The web app is **not deployed yet** — Phase 0 deploys it.
- Fire-and-forget job reliability on serverless (Phase 0).
- Large video uploads on cellular — resumable upload + size guidance.
- Gemini cost / quota at scale.
- App Store review: privacy policy + the "not a coach" disclaimer.

## Suggested workflow

This is a large chapter; build it on its **own branch** (likely its own
session) so it doesn't tangle with the web line. Phase 0 and the Apple account
are the external prerequisites; Phase 1 (monorepo) is code-only and can start
anytime.
