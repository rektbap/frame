-- MatReplay — French + English localization (i18n).
-- Additive. Apply once in the Supabase SQL Editor (runs with elevated privileges).
-- Safe to re-run: IF NOT EXISTS + policies dropped before create.
--
-- Two additions:
--   1. profiles.language_preference — the owner's UI/report language choice.
--   2. analysis_report_localizations — a cached, text-only French (or English)
--      translation of a completed report. The canonical analysis_reports /
--      report_insights rows are never mutated; this is a display-only cache,
--      keyed by (report, locale, source fingerprint) so a changed source
--      invalidates old translations. ON DELETE CASCADE from analysis_reports
--      removes a roll's translations when the report (and roll) are deleted.

-- =====================================================================
-- 1. Profile language preference (auto | en | fr). Existing rows default to
--    'auto' (follow the browser). Existing RLS owner policies already cover
--    updates; belt settings are untouched.
-- =====================================================================

alter table public.profiles
  add column if not exists language_preference text not null default 'auto'
    check (language_preference in ('auto', 'en', 'fr'));

-- =====================================================================
-- 2. Report translation cache.
-- =====================================================================

create table if not exists public.analysis_report_localizations (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.analysis_reports (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  locale text not null check (locale in ('en', 'fr')),
  source_hash text not null,
  translated_report jsonb not null,
  model_name text,
  prompt_version text,
  status text not null default 'ready' check (status in ('ready', 'failed')),
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- One cached translation per report + locale + exact source fingerprint. A
  -- changed source produces a new hash (a new row), so stale advice is never
  -- served, and concurrent requests can't create duplicate chargeable rows.
  unique (report_id, locale, source_hash)
);

create index if not exists arl_report_locale_idx
  on public.analysis_report_localizations (report_id, locale);
create index if not exists arl_user_idx
  on public.analysis_report_localizations (user_id);

-- Table-level grants (prerequisite for the row policies below).
grant select, insert, update, delete
  on public.analysis_report_localizations to authenticated, service_role;

alter table public.analysis_report_localizations enable row level security;

-- Owner-only, with a parent-report ownership EXISTS check (mirrors the
-- user_tag_overrides pattern in 0004). A user can only read or write a
-- translation of a report they own.
drop policy if exists arl_select_own on public.analysis_report_localizations;
create policy arl_select_own on public.analysis_report_localizations
  for select using (
    auth.uid() = user_id and exists (
      select 1 from public.analysis_reports r
      where r.id = report_id and r.user_id = auth.uid()
    )
  );
drop policy if exists arl_insert_own on public.analysis_report_localizations;
create policy arl_insert_own on public.analysis_report_localizations
  for insert with check (
    auth.uid() = user_id and exists (
      select 1 from public.analysis_reports r
      where r.id = report_id and r.user_id = auth.uid()
    )
  );
drop policy if exists arl_update_own on public.analysis_report_localizations;
create policy arl_update_own on public.analysis_report_localizations
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists arl_delete_own on public.analysis_report_localizations;
create policy arl_delete_own on public.analysis_report_localizations
  for delete using (auth.uid() = user_id);
