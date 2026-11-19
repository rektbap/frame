# MatReplay

AI roll review for BJJ. Upload a sparring video ("roll") and MatReplay returns a
conservative, timestamped technical review: the few key moments that changed the
round, the likely technical cause, a suggested correction and drill, and one
priority training focus for next class.

MatReplay is a training tool, not a replacement for a coach. Analysis quality
depends on camera angle and visibility, and the model can be wrong.

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS
- Supabase — auth, Postgres, storage (with row-level security)
- Google Gemini (`gemini-3.5-flash`, with fallback to other flash models) for video analysis
- Zod for validating model output

## Deployment

To put MatReplay online for testers (Vercel + the existing Supabase/Gemini free
tiers), see [DEPLOY.md](DEPLOY.md).

## Required services

1. A Supabase project (free tier is fine for development).
2. A Google Gemini API key — https://aistudio.google.com/apikey

## Environment variables

Copy `.env.example` to `.env.local` and fill in the values:

```bash
cp .env.example .env.local
```

| Variable | Where it's used | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | client + server | Supabase Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | client + server | Supabase anon/public key |
| `SUPABASE_SERVICE_ROLE_KEY` | server only | Service role key — never exposed to the browser |
| `GEMINI_API_KEY` | server only | Gemini API key |
| `GEMINI_MODEL` | server only | Defaults to `gemini-3.5-flash`; stored on each job |
| `NEXT_PUBLIC_MAX_UPLOAD_MB` | client | Upload size guard (free-tier storage cap) |

## Supabase setup

1. Create a project at https://supabase.com and copy the API URL + keys into
   `.env.local`.
2. **Run the schema:** open the Supabase SQL Editor and run the entire contents
   of `supabase/migrations/0001_init.sql`. It creates the tables, row-level
   security policies, the profile-on-signup trigger, and the private `rolls`
   storage bucket with per-user access policies.
3. **Verify storage:** confirm a private bucket named `rolls` now appears under
   Storage. (The migration creates it; if your project blocks bucket creation
   via SQL, create it manually as a **private** bucket named `rolls`.)

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Useful scripts:

- `npm run dev` — start the dev server
- `npm run build` — production build
- `npm run typecheck` — TypeScript check
- `npm run lint` — ESLint

## How analysis works

1. The user uploads a roll; the file is stored in the private `rolls` bucket and
   a `videos` row is created.
2. Creating an analysis job inserts an `analysis_jobs` row (`processing`) and
   kicks off the pipeline server-side without blocking the request. The client
   polls job status.
3. The server downloads the video (service-role), uploads it to the Gemini Files
   API, waits until the file is `ACTIVE`, then calls the model with a versioned
   prompt and a strict JSON schema.
4. The JSON output is validated with Zod. On failure, one repair pass is
   attempted; if it still fails, the job is marked `failed` with the error
   stored.
5. A valid report is persisted (`analysis_reports` + `report_insights`) and shown
   to the user, who can rate each insight.

The pipeline retries transient Gemini failures (model overload / 429, network
blips) with exponential backoff, and falls back across flash models if one stays
overloaded, so a temporary outage doesn't fail the job. The model that actually
produced a report is recorded on the job. The Gemini API key is only ever used
server-side.

## MVP limitations

- Analysis quality depends on video angle and visibility.
- The model may be wrong; timestamps are approximate.
- Not a replacement for a coach.
- BJJ only — no multi-sport support.
- No custom model training and no pose estimation yet.
- No payments or subscriptions yet.
