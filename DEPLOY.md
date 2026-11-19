# Deploying MatReplay

Goal: get a public URL your friends and training partners can test on, for free.

## What hosts what

| Piece | Host | Free? |
|---|---|---|
| The web app (Next.js) | **Vercel** (Hobby plan) | Yes |
| Auth + Postgres + video storage | **Supabase** (free tier) — already set up | Yes |
| Video analysis | **Google Gemini** API (free tier) | Yes |

Vercel is the recommended host — it's made by the Next.js team, deploys this app
with zero config, and gives you a `https://<name>.vercel.app` URL. (Netlify and
Cloudflare Pages also have free tiers, but Vercel is the smoothest for Next.js.)
Supabase and Gemini are already hosted services, so there's nothing extra to deploy.

## Deploy to Vercel (one-time)

1. Push `main` to GitHub (the repo is already at your GitHub).
2. Go to <https://vercel.com>, sign in with GitHub, **Add New → Project**, and
   import the `frame` repo.
3. **Set the Root Directory to `apps/web`.** This is a monorepo; Vercel installs
   from the workspace root automatically and builds the app from `apps/web`.
   Framework preset auto-detects as **Next.js** — leave the build/output settings
   at their defaults.
4. Add the **Environment Variables** below (Project → Settings → Environment
   Variables), for the Production (and Preview) environments.
5. **Deploy.** Future pushes to `main` auto-deploy.

### Environment variables

Copy these from your local `apps/web/.env.local`:

| Name | Notes |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | same page |
| `SUPABASE_SERVICE_ROLE_KEY` | same page — **server-only**, never prefix with `NEXT_PUBLIC_` |
| `GEMINI_API_KEY` | server-only |
| `GEMINI_MODEL` | `gemini-3.5-flash` |
| `NEXT_PUBLIC_MAX_UPLOAD_MB` | `50` (Supabase free-tier cap) |

## Post-deploy: point Supabase auth at the live URL (don't skip)

By default Supabase emails link back to `localhost`, so sign-up confirmation and
password reset will break in production until you add the Vercel URL.

In Supabase → **Authentication → URL Configuration**:
- **Site URL:** `https://<your-app>.vercel.app`
- **Redirect URLs:** add `https://<your-app>.vercel.app/**`

For frictionless testing you can also turn **off** "Confirm email" (Authentication
→ Providers → Email) so friends can sign up and go straight in. Turn it back on
before any real launch.

## Free-tier limits to know (fine for friends testing)

- **Uploads are capped at 50 MB** (Supabase free tier). The upload screen tells
  people to trim a long clip to a single round in their Photos app first. Moving
  to Supabase Pro lifts this (then bump `NEXT_PUBLIC_MAX_UPLOAD_MB` + the bucket).
- **Analysis runs in a serverless function with a 60-second ceiling** on Vercel
  Hobby. Short rolls (≈1–2 min, trimmed) complete comfortably; a long video can
  hit the timeout and leave the job stuck "processing". Keep test clips short. A
  durable job queue is the right fix later for longer videos.
- **Gemini free tier** has per-day request limits — plenty for a handful of
  testers, not for a public launch.

## Sharing with testers

Send people `https://<your-app>.vercel.app`. They sign up with email + password,
upload a short roll from their phone gallery, and get a report. Gather feedback
with the in-app insight ratings.

## Updating the app

Push to `main` → Vercel builds and deploys automatically. Preview deployments are
created for other branches/PRs if you open them.
