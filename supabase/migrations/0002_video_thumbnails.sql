-- MatReplay — per-roll thumbnails.
--
-- A thumbnail is a real frame captured in the browser at upload time (canvas)
-- and stored privately in the existing 'rolls' bucket at
--   {user_id}/{video_id}.thumb.webp
-- so the dashboard can show the actual first moments of each roll. The path's
-- first segment is the user id, so the existing per-user storage policies
-- (rolls_select_own / rolls_insert_own / …) already cover it — no new bucket or
-- policy is needed.
--
-- Nullable: older rolls, and uploads whose codec the browser can't decode, stay
-- null and fall back to the branded placeholder.
alter table public.videos
  add column if not exists thumbnail_path text;
