import { z } from "zod";

// Zod validation for Gemini's `detected_tags` block. Deliberately separate from
// reportSchema so a malformed tag never affects report validation/repair.
//
// Lenient on fields the normalizer sanitizes anyway (slug casing, category,
// evidence_seconds), strict on the small controlled value set `confidence`.
// `category` is optional because the taxonomy (../taxonomy/tags) is the
// authoritative source of a slug's category; the model's value is ignored.
// Allowlisting / dedup / timecode clamping all live in the normalizer.

export const detectedTagSchema = z.object({
  category: z.enum(["position", "technique"]).nullish(),
  slug: z.string().min(1),
  label: z.string().nullish(),
  confidence: z.enum(["high", "medium", "low"]),
  evidence_seconds: z.number().nullish(),
  evidence_note: z.string().nullish(),
});

// Top-level shape. `detected_tags` is kept as unknown[] here so a single bad tag
// can't fail the whole array — callers validate each element with
// `detectedTagSchema.safeParse` and keep the valid ones.
export const tagExtractionSchema = z.object({
  taxonomy_version: z.string().nullish(),
  detected_tags: z.array(z.unknown()).default([]),
});

export type DetectedTag = z.infer<typeof detectedTagSchema>;
export type TagExtraction = z.infer<typeof tagExtractionSchema>;
