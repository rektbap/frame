-- MatReplay — athlete identification (who should the AI coach?).
--
-- Additive migration (never edit an applied one; see 0003/0004 for house style).
--
-- The uploader points at which grappler they are — by tapping a paused frame, a
-- text description, or explicitly asking for a neutral/general review. This is a
-- HUMAN-PROVIDED HINT, never verified identity or person-tracking. One owner-
-- scoped row per video, version-bumped on every edit so a stale analysis can
-- never present itself as current personal coaching: staleness is DERIVED by
-- comparing a report's identity_version to this row's current version.
--
-- Like user_tag_overrides (0004), the identity is written by the owner from the
-- browser (via a server action on the cookie client), so RLS allows owner CRUD
-- AND verifies the parent video is theirs.

create table if not exists public.roll_athlete_identity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  video_id uuid not null unique references public.videos (id) on delete cascade,
  mode text not null check (mode in ('frame_anchor', 'description', 'general')),
  -- frame_anchor only: the paused moment + normalized tap in INTRINSIC video
  -- coordinates (0..1). Null in description/general mode (CHECKs pass on null).
  anchor_seconds numeric check (anchor_seconds >= 0),
  anchor_x_norm numeric check (anchor_x_norm >= 0 and anchor_x_norm <= 1),
  anchor_y_norm numeric check (anchor_y_norm >= 0 and anchor_y_norm <= 1),
  description text check (char_length(description) <= 200),
  -- private marked still (rolls bucket, per-user folder); null if not captured.
  reference_frame_path text,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists roll_athlete_identity_user_idx
  on public.roll_athlete_identity (user_id);

grant select, insert, update, delete on public.roll_athlete_identity to authenticated;
grant select, insert, update, delete on public.roll_athlete_identity to service_role;

alter table public.roll_athlete_identity enable row level security;

-- Owner-only CRUD, and the parent video must belong to the same user (blocks
-- attaching an identity to someone else's roll by guessing video_id).
drop policy if exists roll_athlete_identity_select_own on public.roll_athlete_identity;
create policy roll_athlete_identity_select_own on public.roll_athlete_identity
  for select using (auth.uid() = user_id);

drop policy if exists roll_athlete_identity_insert_own on public.roll_athlete_identity;
create policy roll_athlete_identity_insert_own on public.roll_athlete_identity
  for insert with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.videos v
      where v.id = video_id and v.user_id = auth.uid()
    )
  );

drop policy if exists roll_athlete_identity_update_own on public.roll_athlete_identity;
create policy roll_athlete_identity_update_own on public.roll_athlete_identity
  for update using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.videos v
      where v.id = video_id and v.user_id = auth.uid()
    )
  );

drop policy if exists roll_athlete_identity_delete_own on public.roll_athlete_identity;
create policy roll_athlete_identity_delete_own on public.roll_athlete_identity
  for delete using (auth.uid() = user_id);

-- Per-job immutable snapshot of the identity used, so a late-finishing job can't
-- be read as coaching for a newer selection. identity_version is compared to the
-- roll_athlete_identity row's current version at display time to derive staleness.
alter table public.analysis_jobs
  add column if not exists identity_version integer;
alter table public.analysis_jobs
  add column if not exists identity_snapshot jsonb;

-- Report-level subject attribution + the identity version it was produced for.
alter table public.analysis_reports
  add column if not exists identity_version integer;
alter table public.analysis_reports
  add column if not exists subject_attribution jsonb;

-- Per-insight attribution: whose action this is, and how reliably it is tied to
-- the uploader. Null on pre-feature + general-mode reports (CHECKs pass on null).
alter table public.report_insights
  add column if not exists perspective text
    check (perspective in ('user', 'opponent', 'neutral'));
alter table public.report_insights
  add column if not exists attribution_status text
    check (attribution_status in ('supported', 'uncertain', 'unavailable'));
