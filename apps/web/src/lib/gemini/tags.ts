import { detectedTagSchema } from "@frame/core/schema/tags";
import {
  normalizeDetectedTags,
  type NormalizedTag,
  type RawDetectedTag,
} from "@frame/core/taxonomy/tags";

// Pull full-roll library tags out of the SAME Gemini response that produced the
// report. NEVER throws: on any problem it returns [], so the report path is
// completely unaffected. Parses leniently (fences, array-wrap), validates each
// tag element on its own (one bad tag can't drop the rest), then normalizes
// against the versioned taxonomy (drops unknown slugs, dedupes, sanitizes
// timecodes). A valid response with no tags legitimately returns [].
export function extractTags(
  rawText: string,
  opts: { durationSeconds?: number } = {},
): NormalizedTag[] {
  let obj: unknown;
  try {
    obj = parseLoose(rawText);
  } catch {
    return [];
  }
  if (!obj || typeof obj !== "object") return [];

  const arr = (obj as { detected_tags?: unknown }).detected_tags;
  if (!Array.isArray(arr)) return [];

  const valid: RawDetectedTag[] = [];
  for (const el of arr) {
    const parsed = detectedTagSchema.safeParse(el);
    if (parsed.success) valid.push(parsed.data);
  }
  return normalizeDetectedTags(valid, opts);
}

// Mirror of report.ts's parse: strip ```json fences, unwrap a single-element
// array. Throws on invalid JSON (caller catches → []).
function parseLoose(text: string): unknown {
  const t = text.trim();
  const fenced = t.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const body = fenced ? fenced[1].trim() : t;
  const json = JSON.parse(body);
  return Array.isArray(json) ? json[0] : json;
}
