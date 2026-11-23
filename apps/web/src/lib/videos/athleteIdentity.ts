"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  athleteIdentitySchema,
  type AthleteIdentityMode,
} from "@frame/core/schema/athleteIdentity";

// Persist (or edit) the uploader's athlete-identity selection for a roll. Written
// from the browser on the cookie client, so RLS (owner + parent-video EXISTS,
// migration 0006) enforces ownership; we also derive user_id from the session and
// never trust a client path. Every save bumps `version`, which is how the roll
// page derives whether an existing personalized report is now stale.
//
// `error` is a stable code the client translates, never a user-facing string.
export type SaveIdentityResult = { error: string | null };

const inputSchema = z.object({
  videoId: z.uuid(),
  mode: z.enum(["frame_anchor", "description", "general"]),
  anchorSeconds: z.number().nullish(),
  anchorXNorm: z.number().nullish(),
  anchorYNorm: z.number().nullish(),
  description: z.string().nullish(),
  hasReferenceFrame: z.boolean().optional(),
});

export type SaveIdentityInput = z.infer<typeof inputSchema>;

export async function saveAthleteIdentity(
  input: SaveIdentityInput,
): Promise<SaveIdentityResult> {
  const parsedInput = inputSchema.safeParse(input);
  if (!parsedInput.success) return { error: "invalid" };
  const { videoId, hasReferenceFrame, ...identity } = parsedInput.data;

  // Validate the identity shape itself (mode/anchor/description coherence).
  const parsedIdentity = athleteIdentitySchema.safeParse(identity);
  if (!parsedIdentity.success) return { error: "invalid" };
  const value = parsedIdentity.data;
  const mode = value.mode as AthleteIdentityMode;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "session" };

  // The marked still lives at a fixed per-user path; only a frame_anchor with a
  // captured still references it. Derived server-side, never from the client.
  const referenceFramePath =
    mode === "frame_anchor" && hasReferenceFrame
      ? `${user.id}/${videoId}.anchor.webp`
      : null;

  const row = {
    mode,
    anchor_seconds: mode === "frame_anchor" ? value.anchorSeconds ?? null : null,
    anchor_x_norm: mode === "frame_anchor" ? value.anchorXNorm ?? null : null,
    anchor_y_norm: mode === "frame_anchor" ? value.anchorYNorm ?? null : null,
    description: value.description?.trim() ? value.description.trim() : null,
    reference_frame_path: referenceFramePath,
    updated_at: new Date().toISOString(),
  };

  // Read the current version to bump it (one owner per roll, no concurrent edit).
  const { data: existing } = await supabase
    .from("roll_athlete_identity")
    .select("id, version")
    .eq("video_id", videoId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("roll_athlete_identity")
      .update({ ...row, version: existing.version + 1 })
      .eq("id", existing.id)
      .eq("user_id", user.id);
    if (error) return { error: "saveFailed" };
  } else {
    const { error } = await supabase.from("roll_athlete_identity").insert({
      ...row,
      user_id: user.id,
      video_id: videoId,
      version: 1,
    });
    if (error) return { error: "saveFailed" };
  }

  revalidatePath(`/videos/${videoId}`);
  revalidatePath("/dashboard");
  return { error: null };
}
