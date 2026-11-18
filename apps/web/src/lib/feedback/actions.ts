"use server";

import { createClient } from "@/lib/supabase/server";
import { feedbackSchema, type FeedbackInput } from "@frame/core/schema/feedback";

export type FeedbackResult = { error: string | null };

// Upsert a user's rating for one insight. The unique (insight_id, user_id)
// constraint means one rating per user per insight; RLS keeps it to their own.
export async function submitFeedback(
  input: FeedbackInput,
): Promise<FeedbackResult> {
  const parsed = feedbackSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid feedback." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Sign in to leave feedback." };
  }

  const { error } = await supabase.from("insight_feedback").upsert(
    {
      insight_id: parsed.data.insightId,
      user_id: user.id,
      rating: parsed.data.rating,
      comment: parsed.data.comment?.trim() || null,
    },
    { onConflict: "insight_id,user_id" },
  );
  if (error) {
    return { error: error.message };
  }

  return { error: null };
}
