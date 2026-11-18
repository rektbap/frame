"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { BELT_LEVELS } from "@frame/core/constants";

export type ProfileState = { error: string | null; saved: boolean };

const schema = z.object({ beltLevel: z.enum(BELT_LEVELS).nullable() });

export async function updateProfile(
  _prev: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const raw = String(formData.get("belt_level") ?? "");
  const parsed = schema.safeParse({ beltLevel: raw === "" ? null : raw });
  if (!parsed.success) {
    return { error: "Please choose a valid belt level.", saved: false };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Sign in to update your profile.", saved: false };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ belt_level: parsed.data.beltLevel })
    .eq("id", user.id);
  if (error) {
    return { error: error.message, saved: false };
  }

  return { error: null, saved: true };
}
