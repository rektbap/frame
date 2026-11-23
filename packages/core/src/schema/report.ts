import { z } from "zod";

// Athlete-identification attribution vocabulary (shared with the DB CHECKs in
// 0006 and the deterministic guardrail in ../athlete/attribution).
//   status  — how reliably a claim is tied to the uploader.
//   perspective — whose action an insight describes.
export const SUBJECT_STATUSES = ["supported", "uncertain", "unavailable"] as const;
export const INSIGHT_PERSPECTIVES = ["user", "opponent", "neutral"] as const;
export type SubjectStatus = (typeof SUBJECT_STATUSES)[number];
export type InsightPerspective = (typeof INSIGHT_PERSPECTIVES)[number];

// Report-level subject attribution. Optional/nullish everywhere except `status`
// so the object is meaningful when present but pre-feature + general reports omit
// it entirely. `mode` mirrors roll_athlete_identity.mode.
export const subjectAttributionSchema = z.object({
  mode: z.enum(["frame_anchor", "description", "general"]).nullish(),
  status: z.enum(SUBJECT_STATUSES),
  observed_cues: z.string().nullish(),
  limitations: z.array(z.string()).nullish(),
});
export type SubjectAttribution = z.infer<typeof subjectAttributionSchema>;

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
  // Athlete-identification (nullish: absent on pre-feature + general reports).
  // `perspective` = whose action this is; `attribution_status` = how reliably it
  // is tied to the uploader. Normalized deterministically before persistence.
  perspective: z.enum(INSIGHT_PERSPECTIVES).nullish(),
  attribution_status: z.enum(SUBJECT_STATUSES).nullish(),
});

export const reportSchema = z.object({
  summary: z.string().min(1),
  athlete_profile_assumption: z.string().nullish(),
  overall_pattern: z.string().min(1),
  priority_focus: z.string().min(1),
  insights: z.array(insightSchema).max(3),
  next_training_focus: z.string().min(1),
  caveats: z.array(z.string()).nullish(),
  // Athlete-identification (nullish keeps old reports + the repair pass valid).
  subject_attribution: subjectAttributionSchema.nullish(),
});

export type Report = z.infer<typeof reportSchema>;
export type ReportInsight = z.infer<typeof insightSchema>;
