-- MatReplay — AI-detected roll tags (searchable position/technique library).
--
-- Additive migration (never edit an applied one; see 0002 for the house style).
-- A roll tag is a video-level observation of a position or technique detected
-- across the whole roll — independent of the 3 coaching insights. Tags are
-- validated app-side against the versioned bjj-tags taxonomy (so model wording
-- never trips a DB CHECK), exactly as report position/event text is.
--
-- Security: tags are written ONLY by trusted server code (the service-role
-- client in runAnalysis / the backfill action), which bypasses RLS. The owner-
-- only SELECT policy keeps client reads safe, and there is deliberately NO
-- client insert/update/delete policy — a browser session can never write tags.

create table if not exists public.roll_tags (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.videos (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  category text not null check (category in ('position', 'technique')),
  slug text not null,
  confidence text not null check (confidence in ('high', 'medium', 'low')),
  evidence_seconds integer check (evidence_seconds >= 0),
  evidence_note text,
  source_job_id uuid references public.analysis_jobs (id) on delete set null,
  taxonomy_version text not null,
  prompt_version text not null,
  created_at timestamptz not null default now(),
  -- One row per distinct tag per video — lets us replace a video's tag set
  -- idempotently (delete-then-insert) and keeps the dashboard deduplicated.
  unique (video_id, category, slug)
);

-- Dashboard filter menus + search (per user); roll-detail panel (per video).
create index if not exists roll_tags_user_cat_slug_idx
  on public.roll_tags (user_id, category, slug);
create index if not exists roll_tags_video_idx
  on public.roll_tags (video_id, category);

-- New tables do NOT inherit 0001's one-time `grant ... on all tables`; grant
-- explicitly. Reads to authenticated (RLS-filtered); writes only to service_role.
grant select on public.roll_tags to authenticated;
grant select, insert, update, delete on public.roll_tags to service_role;

alter table public.roll_tags enable row level security;

-- Owner-only reads. No insert/update/delete policy on purpose: model-detected
-- tags are written only by server/service-role code, which bypasses RLS.
drop policy if exists roll_tags_select_own on public.roll_tags;
create policy roll_tags_select_own on public.roll_tags
  for select using (auth.uid() = user_id);
