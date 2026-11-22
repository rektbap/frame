"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { validateManualTitle, TITLE_MAX } from "@frame/core/schema/titles";

// Owner-only manual title edit (inline editor + "Use suggested title"). Always
// stamps title_source='user' — an explicit choice the AI auto-rename will never
// override afterward. RLS (videos_update_own) enforces ownership; the cookie
// client runs as the signed-in user, so a client can't rename another's roll.
export async function updateTitle(input: {
  videoId: string;
  title: string;
}): Promise<{ error: string | null; title?: string }> {
  const parsed = z
    .object({ videoId: z.uuid(), title: z.string() })
    .safeParse(input);
  if (!parsed.success) return { error: "Invalid request." };

  const clean = validateManualTitle(parsed.data.title);
  if (!clean) {
    return { error: `Enter a title of 1–${TITLE_MAX} characters.` };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session expired. Sign in again." };

  const { data, error } = await supabase
    .from("videos")
    .update({
      title: clean,
      title_source: "user",
      title_updated_at: new Date().toISOString(),
    })
    .eq("id", parsed.data.videoId)
    .select("id")
    .maybeSingle();
  if (error) return { error: "Could not save your title. Try again." };
  if (!data) return { error: "Roll not found." };

  // The title shows on the dashboard too; invalidate both routes so the new
  // title isn't stale there after the edit (router.refresh only covers the
  // detail page the editor lives on).
  revalidatePath("/dashboard");
  revalidatePath(`/videos/${parsed.data.videoId}`);

  return { error: null, title: clean };
}
