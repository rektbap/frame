// Create the `videos` row after the file is in Storage. Mirrors the web's
// createVideo server action (apps/web/src/lib/videos/actions.ts): validate the
// metadata with the SHARED Zod schema, derive the storage path from the authed
// user's id (never a client-supplied id), and insert under RLS.
//
// The id + storage path are computed from the signed-in user's own session
// (supabase.auth.getUser()), and the `videos_insert_own` RLS policy enforces
// `user_id = auth.uid()`, so a tampered id can't write into another user's rows.
//
// Deliberately NOT set here (unlike some web columns): `thumbnail_path` (no
// native frame capture yet — a follow-up), and `original_filename` / `title_source`
// (web gates those behind the LIBRARY_EDITING flag + migration 0004; mobile can't
// read a server build flag, so it omits them and lets the DB defaults apply —
// `thumbnail_path` null, `title_source` 'legacy' — keeping the insert valid
// whether or not those migrations are applied).
import { supabase } from "@/lib/supabase";
import { createVideoSchema, type CreateVideoInput } from "@frame/core/schema/forms";

export type CreateRollResult =
  | { ok: true; videoId: string }
  | { ok: false; reason: "invalid" | "session" | "saveFailed" };

export async function createRoll(
  input: CreateVideoInput,
): Promise<CreateRollResult> {
  const parsed = createVideoSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, reason: "invalid" };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, reason: "session" };
  }

  const v = parsed.data;
  const storagePath = `${user.id}/${v.videoId}.${v.ext}`;

  const { error } = await supabase.from("videos").insert({
    id: v.videoId,
    user_id: user.id,
    title: v.title,
    storage_path: storagePath,
    file_size: v.fileSize ?? null,
    mime_type: v.mimeType ?? null,
    belt_level: v.beltLevel ?? null,
    gi_type: v.giType ?? null,
    starting_position: v.startingPosition ?? null,
    analysis_goal: v.analysisGoal,
  });

  if (error) {
    return { ok: false, reason: "saveFailed" };
  }

  return { ok: true, videoId: v.videoId };
}
