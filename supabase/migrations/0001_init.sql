-- Frame MVP — initial schema, row-level security, and storage.
-- Apply once in the Supabase SQL Editor (it runs with elevated privileges).
-- Safe to re-run: tables use IF NOT EXISTS and policies are dropped before create.
--
-- analysis_goal slugs map to the labels in CLAUDE.md:
--   general_review         -> "general roll review"
--   why_passed             -> "why did I get passed?"
--   why_lost_top           -> "why did I lose top position?"
--   why_submission_failed  -> "why did my submission fail?"
--   what_to_focus          -> "what should I focus on?"
--
-- Note: position/event are stored as free text (validated app-side with Zod
-- against the BJJ taxonomy) so model output never fails a DB CHECK. Only small,
-- app-controlled value sets use CHECK constraints.

-- =====================================================================
-- Tables
-- =====================================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  belt_level text check (belt_level in ('white','blue','purple','brown','black')),
  created_at timestamptz not null default now()
);

create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  storage_path text not null,
  file_size bigint,
  mime_type text,
  belt_level text check (belt_level in ('white','blue','purple','brown','black')),
  gi_type text check (gi_type in ('gi','no_gi')),
  starting_position text,
  analysis_goal text not null check (analysis_goal in (
    'general_review','why_passed','why_lost_top','why_submission_failed','what_to_focus'
  )),
  created_at timestamptz not null default now()
);

create table if not exists public.analysis_jobs (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.videos (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'processing' check (status in ('processing','completed','failed')),
  prompt_version text not null,
  model_name text not null,
  error_message text,
  raw_response text,
  validation_errors jsonb,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  processing_ms integer
);

create table if not exists public.analysis_reports (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.videos (id) on delete cascade,
  job_id uuid not null unique references public.analysis_jobs (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  summary text not null,
  athlete_profile_assumption text,
  overall_pattern text not null,
  priority_focus text not null,
  next_training_focus text not null,
  caveats text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.report_insights (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.analysis_reports (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  ordinal integer not null,
  timestamp text not null,
  position text not null,
  event text not null,
  what_happened text not null,
  likely_cause text not null,
  correction text not null,
  drill text not null,
  confidence text not null check (confidence in ('low','medium','high')),
  visibility_notes text,
  unique (report_id, ordinal)
);

create table if not exists public.insight_feedback (
  id uuid primary key default gen_random_uuid(),
  insight_id uuid not null references public.report_insights (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  rating text not null check (rating in ('useful','somewhat_useful','wrong','unclear')),
  comment text,
  created_at timestamptz not null default now(),
  unique (insight_id, user_id)
);

-- =====================================================================
-- Indexes
-- =====================================================================

create index if not exists videos_user_id_created_idx on public.videos (user_id, created_at desc);
create index if not exists analysis_jobs_video_id_idx on public.analysis_jobs (video_id, started_at desc);
create index if not exists analysis_jobs_user_id_idx on public.analysis_jobs (user_id);
create index if not exists analysis_reports_video_id_idx on public.analysis_reports (video_id);
create index if not exists report_insights_report_id_idx on public.report_insights (report_id, ordinal);
create index if not exists insight_feedback_insight_id_idx on public.insight_feedback (insight_id);

-- =====================================================================
-- Role privileges
-- RLS (below) decides which ROWS each user may touch; these GRANTs are the
-- prerequisite table-level access. Supabase normally applies them via default
-- privileges, but tables created through the SQL Editor can miss them — without
-- these you get "permission denied for table ..." even with correct policies.
-- =====================================================================

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

-- =====================================================================
-- Auto-create a profile row on signup
-- =====================================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================================================================
-- Row Level Security — owner-only access on every table
-- =====================================================================

alter table public.profiles enable row level security;
alter table public.videos enable row level security;
alter table public.analysis_jobs enable row level security;
alter table public.analysis_reports enable row level security;
alter table public.report_insights enable row level security;
alter table public.insight_feedback enable row level security;

-- profiles (owner is the row id)
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select using (auth.uid() = id);
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- videos
drop policy if exists videos_select_own on public.videos;
create policy videos_select_own on public.videos
  for select using (auth.uid() = user_id);
drop policy if exists videos_insert_own on public.videos;
create policy videos_insert_own on public.videos
  for insert with check (auth.uid() = user_id);
drop policy if exists videos_update_own on public.videos;
create policy videos_update_own on public.videos
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists videos_delete_own on public.videos;
create policy videos_delete_own on public.videos
  for delete using (auth.uid() = user_id);

-- analysis_jobs
drop policy if exists jobs_select_own on public.analysis_jobs;
create policy jobs_select_own on public.analysis_jobs
  for select using (auth.uid() = user_id);
drop policy if exists jobs_insert_own on public.analysis_jobs;
create policy jobs_insert_own on public.analysis_jobs
  for insert with check (auth.uid() = user_id);
drop policy if exists jobs_update_own on public.analysis_jobs;
create policy jobs_update_own on public.analysis_jobs
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists jobs_delete_own on public.analysis_jobs;
create policy jobs_delete_own on public.analysis_jobs
  for delete using (auth.uid() = user_id);

-- analysis_reports (written server-side via service role, which bypasses RLS;
-- owner policies keep client reads safe)
drop policy if exists reports_select_own on public.analysis_reports;
create policy reports_select_own on public.analysis_reports
  for select using (auth.uid() = user_id);
drop policy if exists reports_insert_own on public.analysis_reports;
create policy reports_insert_own on public.analysis_reports
  for insert with check (auth.uid() = user_id);
drop policy if exists reports_update_own on public.analysis_reports;
create policy reports_update_own on public.analysis_reports
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists reports_delete_own on public.analysis_reports;
create policy reports_delete_own on public.analysis_reports
  for delete using (auth.uid() = user_id);

-- report_insights
drop policy if exists insights_select_own on public.report_insights;
create policy insights_select_own on public.report_insights
  for select using (auth.uid() = user_id);
drop policy if exists insights_insert_own on public.report_insights;
create policy insights_insert_own on public.report_insights
  for insert with check (auth.uid() = user_id);
drop policy if exists insights_update_own on public.report_insights;
create policy insights_update_own on public.report_insights
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists insights_delete_own on public.report_insights;
create policy insights_delete_own on public.report_insights
  for delete using (auth.uid() = user_id);

-- insight_feedback
drop policy if exists feedback_select_own on public.insight_feedback;
create policy feedback_select_own on public.insight_feedback
  for select using (auth.uid() = user_id);
drop policy if exists feedback_insert_own on public.insight_feedback;
create policy feedback_insert_own on public.insight_feedback
  for insert with check (auth.uid() = user_id);
drop policy if exists feedback_update_own on public.insight_feedback;
create policy feedback_update_own on public.insight_feedback
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists feedback_delete_own on public.insight_feedback;
create policy feedback_delete_own on public.insight_feedback
  for delete using (auth.uid() = user_id);

-- =====================================================================
-- Storage: private 'rolls' bucket. Objects are keyed {user_id}/{video_id}.{ext}
-- so the first path segment must match the requesting user.
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit)
values ('rolls', 'rolls', false, 52428800)  -- 50 MB
on conflict (id) do nothing;

drop policy if exists rolls_select_own on storage.objects;
create policy rolls_select_own on storage.objects
  for select using (
    bucket_id = 'rolls' and (storage.foldername(name))[1] = auth.uid()::text
  );
drop policy if exists rolls_insert_own on storage.objects;
create policy rolls_insert_own on storage.objects
  for insert with check (
    bucket_id = 'rolls' and (storage.foldername(name))[1] = auth.uid()::text
  );
drop policy if exists rolls_update_own on storage.objects;
create policy rolls_update_own on storage.objects
  for update using (
    bucket_id = 'rolls' and (storage.foldername(name))[1] = auth.uid()::text
  ) with check (
    bucket_id = 'rolls' and (storage.foldername(name))[1] = auth.uid()::text
  );
drop policy if exists rolls_delete_own on storage.objects;
create policy rolls_delete_own on storage.objects
  for delete using (
    bucket_id = 'rolls' and (storage.foldername(name))[1] = auth.uid()::text
  );
