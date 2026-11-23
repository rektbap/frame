import { validateTitle } from "@frame/core/schema/titles";

// Pull the optional roll title out of the SAME Gemini response that produced the
// report (no extra model call). NEVER throws: on any problem it returns null, so
// the report/tag/title paths stay fully independent — a bad or missing title can
// never affect the saved report. Mirrors tags.ts's lenient parse, then defers to
// the shared validateTitle (length, generic, model-unsupported → null).
export function extractTitle(rawText: string): string | null {
  let obj: unknown;
  try {
    obj = parseLoose(rawText);
  } catch {
    return null;
  }
  if (!obj || typeof obj !== "object") return null;
  // validateTitle reads suggested_title / title_supported / title_rationale and
  // ignores the surrounding report + detected_tags fields.
  return validateTitle(obj);
}

// Mirror of tags.ts's parse: strip ```json fences, unwrap a single-element
// array. Throws on invalid JSON (caller catches → null).
function parseLoose(text: string): unknown {
  const t = text.trim();
  const fenced = t.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const body = fenced ? fenced[1].trim() : t;
  const json = JSON.parse(body);
  return Array.isArray(json) ? json[0] : json;
}
