import { z } from "zod";

// Title validation, kept separate from reportSchema so a bad/missing AI title
// can never fail an otherwise-valid analysis.

export const TITLE_MAX = 72;

// The model's optional title block (nested in the combined analysis response).
export const suggestedTitleSchema = z.object({
  suggested_title: z.string(),
  title_supported: z.boolean().nullish(),
  title_rationale: z.string().nullish(),
});

// Manual title edit (inline editor / "Use suggested title").
export const titleEditSchema = z.object({
  title: z.string().trim().min(1).max(TITLE_MAX),
});

// Vague titles we never auto-apply — prefer leaving the original over a generic.
const GENERIC = new Set([
  "roll",
  "bjj roll",
  "sparring",
  "sparring session",
  "bjj sparring session",
  "training session",
  "jiu jitsu",
  "jiu-jitsu",
  "grappling",
  "untitled",
  "video",
]);

// Validate a model-suggested title block → the clean title to use, or null if
// unusable (unparseable, model-unsupported, empty, over-length, or generic).
export function validateTitle(raw: unknown): string | null {
  const parsed = suggestedTitleSchema.safeParse(raw);
  if (!parsed.success) return null;
  if (parsed.data.title_supported === false) return null;
  const t = parsed.data.suggested_title.trim().replace(/\s+/g, " ");
  if (!t) return null;
  if (t.length > TITLE_MAX) return null;
  if (GENERIC.has(t.toLowerCase())) return null;
  return t;
}

// Validate a user-entered title → trimmed string, or null if invalid.
export function validateManualTitle(raw: unknown): string | null {
  const parsed = titleEditSchema.safeParse({ title: raw });
  return parsed.success ? parsed.data.title : null;
}
