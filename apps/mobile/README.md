# MatReplay — mobile (Expo)

The native MatReplay app (iOS + Android, one Expo/React Native codebase). It reads
and writes the **same Supabase project** as the web app and reuses the shared
`@frame/core` package (design tokens, Zod schemas, constants, types). It is built
in phases — see [`docs/mobile-app-plan.md`](../../docs/mobile-app-plan.md).

Shipped so far: dark-first theme from the shared v2 tokens, email+password auth,
the rolls list, and **upload from Photos/Files** (Phase 5).

## Requirements

- Node + npm (the repo is an npm-workspaces monorepo; run `npm install` at the root).
- The [Expo Go](https://expo.dev/go) app on a simulator/device, or an EAS dev build.
- The same Supabase project the web app uses (its URL + anon key).

## Environment

Only `EXPO_PUBLIC_*` values belong in the mobile app — Expo inlines them into the
client bundle, so they are **not** secret. Server-only secrets
(`SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`) stay in `apps/web` and must never
appear here.

Copy `.env.example` to `.env.local` (gitignored) and fill in:

| Variable | Required for | Notes |
| --- | --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL` | auth, rolls, upload | Same value as web's `NEXT_PUBLIC_SUPABASE_URL` |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | auth, rolls, upload | The anon/public key only — never the service role key |
| `EXPO_PUBLIC_MAX_UPLOAD_MB` | upload | Max clip size in MB. Default `50` (the free-tier bucket ceiling) |
| `EXPO_PUBLIC_API_URL` | analysis (see below) | Base URL of the deployed web API, e.g. `https://matreplay.xyz` |

Without the two Supabase values the app still boots to the login screen, but
sign-in, the rolls list, and upload are disabled with a clear "connect Supabase"
message.

## Run it

```bash
npm install            # from the repo root
npm run start --workspace @frame/mobile   # or: cd apps/mobile && npx expo start
```

Then open the project in Expo Go (press `i` for iOS simulator, `a` for Android).

## Upload flow (Phase 5)

1. Pick a roll from **Photos** (`expo-image-picker`, videos only) or **Files**
   (`expo-document-picker`).
2. The clip is validated with the shared `@frame/core/video` rule: common video
   formats are accepted, and a file with an **empty MIME type** is accepted when
   it has a video extension (iOS galleries often report no MIME type). Clips over
   `EXPO_PUBLIC_MAX_UPLOAD_MB` are rejected with guidance.
   - Unlike the web, the app does **not** compress large originals yet, so a clip
     over the cap must be trimmed/exported smaller first. (Follow-up: native
     client-side compression.)
3. Optional metadata (belt, gi/no-gi, starting position, analysis goal) is
   validated with the shared `createVideoSchema` and taxonomy constants.
4. The clip uploads to the private `rolls` Storage bucket via the authed client
   (RLS; object key `{user_id}/{video_id}.{ext}`, same convention as web), with
   real upload progress.
5. A `videos` row is created (RLS-scoped; the user id is derived from the session,
   never client-supplied).

### Analysis trigger

After the row is created the app starts analysis via the deployed web API. The
`POST /api/analyze` route accepts the Supabase **bearer token** the app sends
(`Authorization: Bearer <access token>`, validated with `supabase.auth.getUser`,
scoped to the user's RLS) — no cookies needed. `src/lib/analysis.ts` POSTs
`{ videoId }` to `${EXPO_PUBLIC_API_URL}/api/analyze`; the deployed API creates the
job and runs Gemini, and the rolls list polls it to completion. The same call
backs the rolls-list **Retry analysis** action (`src/rolls/actions.ts`).

If `EXPO_PUBLIC_API_URL` is unset, upload still works but the roll stays
**Uploaded** and the app says analysis must be run from the web.

## Known limitations (MVP)

- No client-side video compression yet, so clips over the size cap are rejected.
- No native video playback / report screen yet (Phase 6) or settings (Phase 7).
- Analysis quality depends on camera angle and visibility; the model can be wrong;
  this is a training tool, not a replacement for a coach.
