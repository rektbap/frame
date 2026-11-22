"use server";

import { createClient } from "@/lib/supabase/server";
import { createVideoSchema, type CreateVideoInput } from "@frame/core/schema/forms";
import { LIBRARY_EDITING } from "@/lib/flags";

export type CreateVideoResult = { error: string | null; videoId?: string };

// Called from the client after the file has been uploaded to Storage. The
// storage path and user_id are derived from the server session, so a client
// can never create a row pointing at another user's file.
export async function createVideo(
  input: CreateVideoInput,
): Promise<CreateVideoResult> {
  const parsed = createVideoSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid upload details.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Your session expired. Sign in again." };
  }

  const v = parsed.data;
  const storagePath = `${user.id}/${v.videoId}.${v.ext}`;
  // Derived server-side (never trust a client path). Matches the fixed path the
  // browser uploads the captured frame to, under the user's own folder.
  const thumbnailPath = v.hasThumbnail
    ? `${user.id}/${v.videoId}.thumb.webp`
    : null;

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
    thumbnail_path: thumbnailPath,
    // Title provenance columns only exist once migration 0004 is applied, which
    // happens together with turning the flag on. Gating the write keeps flag-off
    // uploads byte-identical to before and independent of that migration.
    // Protective default: only a title the client reports as filename-sourced is
    // eligible for AI auto-rename; anything else stays as the user left it.
    ...(LIBRARY_EDITING
      ? {
          original_filename: v.originalFilename ?? null,
          title_source: v.titleSource ?? "user",
        }
      : {}),
  });

  if (error) {
    return { error: `Could not save your roll: ${error.message}` };
  }

  return { error: null, videoId: v.videoId };
}
