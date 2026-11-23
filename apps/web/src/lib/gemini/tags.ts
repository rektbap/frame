import {
  MediaResolution,
  createPartFromUri,
  createUserContent,
} from "@google/genai";
import { detectedTagSchema } from "@frame/core/schema/tags";
import {
  normalizeDetectedTags,
  type NormalizedTag,
  type RawDetectedTag,
} from "@frame/core/taxonomy/tags";
import { getGeminiClient, withRetry } from "@/lib/gemini/analyze";
import { buildTagOnlyPrompt } from "@/lib/gemini/prompt";

const PROCESSING_TIMEOUT_MS = 90_000;
const POLL_INTERVAL_MS = 3000;

// SERVER-ONLY. Backfill tags for an existing roll with a tag-only Gemini pass on
// the original video — never touches the stored coaching report. Reuses the
// analyze client/retry helpers. Returns normalized tags ([] is valid).
export async function generateTagsForVideo(input: {
  bytes: Blob;
  mimeType: string;
  model: string;
}): Promise<NormalizedTag[]> {
  const ai = getGeminiClient();

  const uploaded = await withRetry(() =>
    ai.files.upload({
      file: input.bytes,
      config: { mimeType: input.mimeType },
    }),
  );
  const name = uploaded.name;
  if (!name) throw new Error("Gemini did not return a file name after upload.");

  try {
    let file = uploaded;
    const deadline = Date.now() + PROCESSING_TIMEOUT_MS;
    while (String(file.state) === "PROCESSING") {
      if (Date.now() > deadline) {
        throw new Error("Gemini timed out while processing the video.");
      }
      await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
      file = await withRetry(() => ai.files.get({ name }));
    }
    if (String(file.state) === "FAILED" || !file.uri || !file.mimeType) {
      throw new Error("Gemini could not process the video file.");
    }
    const fileUri = file.uri;
    const fileMimeType = file.mimeType;

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: input.model,
        contents: createUserContent([
          createPartFromUri(fileUri, fileMimeType),
          buildTagOnlyPrompt(),
        ]),
        config: {
          responseMimeType: "application/json",
          mediaResolution: MediaResolution.MEDIA_RESOLUTION_LOW,
          temperature: 0.3,
        },
      }),
    );
    const text = response.text?.trim();
    if (!text) return [];
    return extractTags(text);
  } finally {
    try {
      await ai.files.delete({ name });
    } catch {
      // ignore cleanup failures; uploaded files auto-expire
    }
  }
}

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
