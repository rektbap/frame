import {
  GoogleGenAI,
  MediaResolution,
  createPartFromUri,
  createUserContent,
} from "@google/genai";
import {
  buildAnalysisPrompt,
  type IdentityPromptInput,
} from "@/lib/gemini/prompt";

// SERVER-ONLY. Uses GEMINI_API_KEY, which must never reach the client.

export type AnalyzeInput = {
  bytes: Blob;
  mimeType: string;
  model: string;
  goal: string;
  beltLevel?: string | null;
  giType?: string | null;
  startingPosition?: string | null;
  // Athlete identification (flag-gated). `identity` threads the selection into
  // the prompt; `referenceFrame` is the ring-marked still, sent as an extra part.
  identity?: IdentityPromptInput;
  referenceFrame?: { bytes: Blob; mimeType: string };
};

const PROCESSING_TIMEOUT_MS = 2 * 60 * 1000;
const POLL_INTERVAL_MS = 3000;
const GENERATE_RETRIES = 3;
const RETRY_BASE_MS = 2000;

// Flatten an error and its cause chain into one searchable string. Node's
// `TypeError: fetch failed` hides the real reason (e.g. ECONNRESET) in err.cause.
export function describeError(err: unknown): string {
  const parts: string[] = [];
  let current: unknown = err;
  for (let depth = 0; current && depth < 5; depth++) {
    if (current instanceof Error) {
      parts.push(current.message);
      const code = (current as { code?: unknown }).code;
      if (typeof code === "string") parts.push(code);
      current = (current as { cause?: unknown }).cause;
    } else {
      parts.push(String(current));
      break;
    }
  }
  return parts.filter(Boolean).join(" | ");
}

// Transient, retryable failures: model overload (503/429), upstream 5xx, and
// network blips (Node surfaces these as "fetch failed" plus a cause like
// ECONNRESET / socket hang up / ETIMEDOUT).
function isTransient(err: unknown): boolean {
  return /"code":\s*(?:429|500|502|503|504)|UNAVAILABLE|RESOURCE_EXHAUSTED|overloaded|high demand|fetch failed|ECONNRESET|ETIMEDOUT|EAI_AGAIN|ENOTFOUND|socket hang up|terminated|UND_ERR|other side closed/i.test(
    describeError(err),
  );
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }
  return new GoogleGenAI({ apiKey });
}

// Retries a call on transient errors with exponential backoff + jitter.
export async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= GENERATE_RETRIES; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt < GENERATE_RETRIES && isTransient(err)) {
        const delay =
          RETRY_BASE_MS * 2 ** attempt + Math.floor(Math.random() * 500);
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

// Alternate flash models to try if the primary stays overloaded after retries.
// They have separate capacity, so a fallback often succeeds during a spike; the
// uploaded video is reused across attempts.
function modelChain(primary: string): string[] {
  return [
    ...new Set([
      primary,
      "gemini-3.5-flash",
      "gemini-3.5-flash-lite",
      "gemini-flash-latest",
    ]),
  ];
}

// Runs the Gemini Files API pipeline and returns the raw JSON text plus the
// model that actually produced it. Validation/persistence happen in the caller.
export async function analyzeVideo(
  input: AnalyzeInput,
): Promise<{ rawText: string; usedModel: string }> {
  const ai = getGeminiClient();
  // Name of an optional reference-frame upload, deleted alongside the video.
  let frameName: string | undefined;

  // 1. Upload the video to the Files API (retried on transient/network errors).
  const uploaded = await withRetry(() =>
    ai.files.upload({
      file: input.bytes,
      config: { mimeType: input.mimeType },
    }),
  );
  const name = uploaded.name;
  if (!name) {
    throw new Error("Gemini did not return a file name after upload.");
  }

  try {
    // 2. Poll until the file is ACTIVE (guard against FAILED and timeout).
    let file = uploaded;
    const deadline = Date.now() + PROCESSING_TIMEOUT_MS;
    while (String(file.state) === "PROCESSING") {
      if (Date.now() > deadline) {
        throw new Error("Gemini timed out while processing the video.");
      }
      await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
      file = await withRetry(() => ai.files.get({ name }));
    }
    if (String(file.state) === "FAILED") {
      throw new Error("Gemini could not process the video file.");
    }
    if (!file.uri || !file.mimeType) {
      throw new Error("Processed video is missing a URI.");
    }
    // Capture after narrowing — the retry closure below widens file.* otherwise.
    const fileUri = file.uri;
    const fileMimeType = file.mimeType;

    // 2b. Optional ring-marked reference still (athlete-ID anchor). Upload +
    //     activate it too, and present it as the FIRST part so the model sees the
    //     cue before the video. Best-effort: a frame failure must never fail the
    //     analysis — we fall back to the text anchor already in the prompt.
    let framePart: ReturnType<typeof createPartFromUri> | undefined;
    if (input.referenceFrame) {
      try {
        const up = await withRetry(() =>
          ai.files.upload({
            file: input.referenceFrame!.bytes,
            config: { mimeType: input.referenceFrame!.mimeType },
          }),
        );
        if (up.name) {
          frameName = up.name;
          let f = up;
          const frameDeadline = Date.now() + 30_000;
          while (String(f.state) === "PROCESSING" && Date.now() < frameDeadline) {
            await new Promise((resolve) => setTimeout(resolve, 1000));
            f = await withRetry(() => ai.files.get({ name: up.name! }));
          }
          if (String(f.state) !== "FAILED" && f.uri && f.mimeType) {
            framePart = createPartFromUri(f.uri, f.mimeType);
          }
        }
      } catch {
        // Ignore — proceed with the text anchor only.
      }
    }

    // 3. Request the structured review as JSON. Try the primary model, then
    //    fall back to alternates if it stays overloaded after retries.
    const prompt = buildAnalysisPrompt({
      goal: input.goal,
      beltLevel: input.beltLevel,
      giType: input.giType,
      startingPosition: input.startingPosition,
      // The prompt is told a marked frame is attached only when one really is.
      identity: input.identity
        ? { ...input.identity, hasReferenceFrame: Boolean(framePart) }
        : undefined,
    });

    let rawText: string | undefined;
    let usedModel = input.model;
    let lastErr: unknown;
    for (const model of modelChain(input.model)) {
      try {
        const response = await withRetry(() =>
          ai.models.generateContent({
            model,
            contents: createUserContent(
              framePart
                ? [framePart, createPartFromUri(fileUri, fileMimeType), prompt]
                : [createPartFromUri(fileUri, fileMimeType), prompt],
            ),
            config: {
              responseMimeType: "application/json",
              mediaResolution: MediaResolution.MEDIA_RESOLUTION_LOW,
              temperature: 0.4,
            },
          }),
        );
        const text = response.text?.trim();
        if (!text) {
          throw new Error("Gemini returned an empty response.");
        }
        rawText = text;
        usedModel = model;
        break;
      } catch (err) {
        lastErr = err;
        if (isTransient(err)) {
          continue; // still overloaded after retries — try the next model
        }
        throw err; // non-transient — fail fast
      }
    }
    if (rawText === undefined) {
      throw lastErr instanceof Error
        ? lastErr
        : new Error("All Gemini models were unavailable. Please try again.");
    }
    return { rawText, usedModel };
  } finally {
    // Best-effort cleanup (video + optional reference frame); uploaded files
    // also auto-expire after ~48h.
    for (const n of [name, frameName]) {
      if (!n) continue;
      try {
        await ai.files.delete({ name: n });
      } catch {
        // ignore cleanup failures
      }
    }
  }
}
