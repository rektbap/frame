import {
  GoogleGenAI,
  MediaResolution,
  createPartFromUri,
  createUserContent,
} from "@google/genai";
import { buildAnalysisPrompt } from "@/lib/gemini/prompt";

// SERVER-ONLY. Uses GEMINI_API_KEY, which must never reach the client.

export type AnalyzeInput = {
  bytes: Blob;
  mimeType: string;
  model: string;
  goal: string;
  beltLevel?: string | null;
  giType?: string | null;
  startingPosition?: string | null;
};

const PROCESSING_TIMEOUT_MS = 2 * 60 * 1000;
const POLL_INTERVAL_MS = 3000;
const GENERATE_RETRIES = 3;
const RETRY_BASE_MS = 2000;

// Gemini returns 503 (model overloaded) and 429 (rate limit) as transient,
// retryable errors. The SDK packs the status into the thrown error message.
function isTransient(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /"code":\s*(?:503|429)|UNAVAILABLE|RESOURCE_EXHAUSTED|overloaded|high demand/i.test(
    msg,
  );
}

// Retries a call on transient errors with exponential backoff + jitter.
async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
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

// Runs the Gemini Files API pipeline and returns the model's raw JSON text.
// Parsing, validation, repair, and persistence happen in the caller (Phase 7).
export async function analyzeVideo(input: AnalyzeInput): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }
  const ai = new GoogleGenAI({ apiKey });

  // 1. Upload the video to the Files API.
  const uploaded = await ai.files.upload({
    file: input.bytes,
    config: { mimeType: input.mimeType },
  });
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
      file = await ai.files.get({ name });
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

    // 3. Request the structured review as JSON.
    const prompt = buildAnalysisPrompt({
      goal: input.goal,
      beltLevel: input.beltLevel,
      giType: input.giType,
      startingPosition: input.startingPosition,
    });
    const response = await withRetry(() =>
      ai.models.generateContent({
        model: input.model,
        contents: createUserContent([
          createPartFromUri(fileUri, fileMimeType),
          prompt,
        ]),
        config: {
          responseMimeType: "application/json",
          mediaResolution: MediaResolution.MEDIA_RESOLUTION_LOW,
          temperature: 0.4,
        },
      }),
    );

    const rawText = response.text?.trim();
    if (!rawText) {
      throw new Error("Gemini returned an empty response.");
    }
    return rawText;
  } finally {
    // Best-effort cleanup; uploaded files also auto-expire after ~48h.
    try {
      await ai.files.delete({ name });
    } catch {
      // ignore cleanup failures
    }
  }
}
