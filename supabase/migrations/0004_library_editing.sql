-- MatReplay — user tag edits + title provenance (library editing).
--
-- Additive migration (never edit an applied one; see 0003 for the house style).
--
-- Tag edits are a USER-owned override layer, kept separate from the AI machine
-- layer (roll_tags) so re-extraction / reanalysis never undoes a correction:
--   effective tags = (reliable AI tags - hidden) + (user-added), deduped.
-- Unlike roll_tags (server-only writes), overrides are written by the owner from
-- the browser, so RLS allows owner CRUD AND verifies the parent video is theirs.

create table if not exists public.user_tag_overrides (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  video_id uuid not null references public.videos (id) on delete cascade,
  category text not null check (category in ('position', 'technique')),
  action text not null check (action in ('hide', 'add')),
  -- canonical slug for AI/taxonomy tags, or a normalized custom label
  normalized_key text not null check (char_length(normalized_key) between 1 and 60),
  slug text,                         -- canonical slug; null for a custom tag
  label text not null check (char_length(label) between 1 and 60),
  is_custom boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, video_id, category, normalized_key)
);

create index if not exists user_tag_overrides_video_idx
  on public.user_tag_overrides (video_id);
create index if not exists user_tag_overrides_user_video_idx
  on public.user_tag_overrides (user_id, video_id);

grant select, insert, update, delete on public.user_tag_overrides to authenticated;
grant select, insert, update, delete on public.user_tag_overrides to service_role;

alter table public.user_tag_overrides enable row level security;

-- Owner-only CRUD, and the parent video must belong to the same user (blocks
-- adding overrides to someone else's roll by guessing video_id).
drop policy if exists user_tag_overrides_select_own on public.user_tag_overrides;
create policy user_tag_overrides_select_own on public.user_tag_overrides
  for select using (auth.uid() = user_id);

drop policy if exists user_tag_overrides_insert_own on public.user_tag_overrides;
create policy user_tag_overrides_insert_own on public.user_tag_overrides
  for insert with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.videos v
      where v.id = video_id and v.user_id = auth.uid()
    )
  );

drop policy if exists user_tag_overrides_update_own on public.user_tag_overrides;
create policy user_tag_overrides_update_own on public.user_tag_overrides
  for update using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.videos v
      where v.id = video_id and v.user_id = auth.uid()
    )
  );

drop policy if exists user_tag_overrides_delete_own on public.user_tag_overrides;
create policy user_tag_overrides_delete_own on public.user_tag_overrides
  for delete using (auth.uid() = user_id);

-- Title provenance on videos (additive). Existing rows default to 'legacy' so a
-- post-deploy reanalysis never auto-renames a title whose origin we can't trust.
alter table public.videos
  add column if not exists original_filename text;
alter table public.videos
  add column if not exists title_source text not null default 'legacy'
    check (title_source in ('filename', 'ai', 'user', 'legacy'));
alter table public.videos
  add column if not exists ai_title_suggestion text;
alter table public.videos
  add column if not exists title_updated_at timestamptz;
