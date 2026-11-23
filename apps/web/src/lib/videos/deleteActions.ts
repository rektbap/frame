"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

// Permanent, owner-only roll deletion. Runs as the signed-in user's session, so
// RLS (videos_delete_own + rolls_delete_own) enforces ownership on top of the
// explicit user_id checks here (defense in depth). Storage objects are removed
// FIRST, then the videos row — whose FK ON DELETE CASCADE clears every dependent
// record (analysis_jobs, analysis_reports, report_insights, insight_feedback,
// roll_tags, user_tag_overrides, roll_athlete_identity; title metadata lives on
// the row itself). The private athlete-ID reference still is removed explicitly
// below (storage objects don't cascade).
//
// Order matters because Postgres and Storage are not one transaction: deleting
// storage first means a storage failure leaves the roll fully intact and
// retryable, and a row delete after the objects are already gone is idempotent
// on retry. An in-flight analysis can't resurrect the roll either — runAnalysis'
// writes are FK-keyed to this video, so after the row is gone its report/tag
// inserts fail and its title/job updates affect no rows.
//
// `error` is a stable "error" code (or null); the client translates it.
const GENERIC_ERROR = "error";

export async function deleteVideo(input: {
  videoId: string;
}): Promise<{ error: string | null }> {
  const parsed = z.object({ videoId: z.uuid() }).safeParse(input);
  if (!parsed.success) return { error: GENERIC_ERROR };
  const { videoId } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: GENERIC_ERROR };

  // Server-trusted paths from the owner's own row (never from the client). RLS
  // already limits this read to the owner; the explicit user_id check makes the
  // ownership requirement obvious and independent of policy. A missing/foreign
  // roll returns the same generic error (non-enumerating).
  const { data: video } = await supabase
    .from("videos")
    .select("id, storage_path, thumbnail_path")
    .eq("id", videoId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!video) return { error: GENERIC_ERROR };

  // 1. Remove owned storage objects (original video + thumbnail). remove() is
  //    idempotent — a missing object is simply absent from the result, not an
  //    error — so a retry after a partial delete is safe. If it genuinely fails,
  //    stop here: the DB row is untouched, so the roll stays listed and the user
  //    can retry rather than ending up with an orphaned file.
  const paths = [
    video.storage_path,
    video.thumbnail_path,
    // Athlete-ID reference still (fixed per-user path; absent for most rolls —
    // remove() ignores a missing object, so including it unconditionally is safe).
    `${user.id}/${videoId}.anchor.webp`,
  ].filter((p): p is string => Boolean(p));
  if (paths.length > 0) {
    const { error: storageErr } = await supabase.storage
      .from("rolls")
      .remove(paths);
    if (storageErr) return { error: GENERIC_ERROR };
  }

  // 2. Delete the row; the FK cascade removes every dependent record. Report
  //    success only once this confirms a row was deleted.
  const { data: deleted, error: dbErr } = await supabase
    .from("videos")
    .delete()
    .eq("id", videoId)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();
  if (dbErr || !deleted) return { error: GENERIC_ERROR };

  revalidatePath("/dashboard");
  return { error: null };
}
