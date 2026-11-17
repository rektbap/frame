import { z } from "zod";

// Validates the model's structured review. `confidence` is a strict enum (it
// drives UI styling and a DB CHECK). Position/event/likely_cause are free text
// — the prompt steers them to the BJJ taxonomy, but we don't reject an
// otherwise-good review over minor wording, matching the DB's free-text columns.
export const insightSchema = z.object({
  timestamp: z.string().min(1),
  position: z.string().min(1),
  event: z.string().min(1),
  what_happened: z.string().min(1),
  likely_cause: z.string().min(1),
  correction: z.string().min(1),
  drill: z.string().min(1),
  confidence: z.enum(["low", "medium", "high"]),
  visibility_notes: z.string().nullish(),
});

export const reportSchema = z.object({
  summary: z.string().min(1),
  athlete_profile_assumption: z.string().nullish(),
  overall_pattern: z.string().min(1),
  priority_focus: z.string().min(1),
  insights: z.array(insightSchema).max(3),
  next_training_focus: z.string().min(1),
  caveats: z.array(z.string()).nullish(),
});

export type Report = z.infer<typeof reportSchema>;
export type ReportInsight = z.infer<typeof insightSchema>;
