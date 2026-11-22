"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { canonicalTag } from "@frame/core/taxonomy/tags";
import { normalizeCustomLabel } from "@frame/core/taxonomy/overrides";

// Owner-only tag editing. The editor sends the desired override set (AI tags to
// hide + tags the user added); this replaces the video's overrides. RLS also
// enforces ownership + parent-video ownership; we set user_id from the session.
// AI evidence (roll_tags) is never touched, so reanalysis can't undo edits.

const editSchema = z.object({
  videoId: z.uuid(),
  hides: z
    .array(
      z.object({
        category: z.enum(["position", "technique"]),
        slug: z.string().min(1),
      }),
    )
    .max(200),
  adds: z
    .array(
      z.object({
        category: z.enum(["position", "technique"]),
        slug: z.string().nullish(),
        label: z.string().trim().min(1).max(40),
        isCustom: z.boolean(),
      }),
    )
    .max(200),
});

export type SaveTagEditsInput = z.infer<typeof editSchema>;

type OverrideRow = {
  user_id: string;
  video_id: string;
  category: "position" | "technique";
  action: "hide" | "add";
  normalized_key: string;
  slug: string | null;
  label: string;
  is_custom: boolean;
};

export async function saveTagEdits(
  input: SaveTagEditsInput,
): Promise<{ error: string | null }> {
  const parsed = editSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid edits." };
  }
  const { videoId, hides, adds } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session expired. Sign in again." };

  // Confirm ownership (RLS enforces it too).
  const { data: video } = await supabase
    .from("videos")
    .select("id")
    .eq("id", videoId)
    .maybeSingle();
  if (!video) return { error: "Roll not found." };

  const rows: OverrideRow[] = [];
  const seen = new Set<string>(); // one row per (category, key); add beats hide.

  // Adds first so a re-add of a previously hidden AI tag wins over the hide.
  for (const a of adds) {
    let key: string;
    let slug: string | null;
    let label: string;
    let isCustom: boolean;
    if (a.isCustom) {
      label = a.label.trim();
      if (label.length < 2) continue;
      key = normalizeCustomLabel(label);
      slug = null;
      isCustom = true;
    } else {
      const canon = canonicalTag(a.slug ?? a.label);
      if (!canon || canon.category !== a.category) continue; // unknown slug dropped
      key = canon.slug;
      slug = canon.slug;
      label = canon.label;
      isCustom = false;
    }
    if (!key) continue;
    const k = `${a.category}:${key}`;
    if (seen.has(k)) continue;
    seen.add(k);
    rows.push({
      user_id: user.id,
      video_id: videoId,
      category: a.category,
      action: "add",
      normalized_key: key,
      slug,
      label,
      is_custom: isCustom,
    });
  }

  // Hides for AI tags (canonical slugs) not already re-added.
  for (const h of hides) {
    const canon = canonicalTag(h.slug);
    if (!canon || canon.category !== h.category) continue;
    const k = `${h.category}:${canon.slug}`;
    if (seen.has(k)) continue;
    seen.add(k);
    rows.push({
      user_id: user.id,
      video_id: videoId,
      category: h.category,
      action: "hide",
      normalized_key: canon.slug,
      slug: canon.slug,
      label: canon.label,
      is_custom: false,
    });
  }

  // Idempotent replace of this video's override set.
  const del = await supabase
    .from("user_tag_overrides")
    .delete()
    .eq("video_id", videoId);
  if (del.error) return { error: del.error.message };
  if (rows.length > 0) {
    const ins = await supabase.from("user_tag_overrides").insert(rows);
    if (ins.error) return { error: ins.error.message };
  }

  // Effective tags render on the dashboard cards too; invalidate both routes so
  // the edited tag set isn't stale there after the edit.
  revalidatePath("/dashboard");
  revalidatePath(`/videos/${videoId}`);

  return { error: null };
}
