import { getGeminiClient, withRetry } from "@/lib/gemini/analyze";
import {
  REPORT_SCHEMA_TEXT,
  SUBJECT_ATTRIBUTION_SCHEMA_TEXT,
} from "@/lib/gemini/prompt";
import { reportSchema, type Report } from "@frame/core/schema/report";
import { ATHLETE_ID_ENABLED } from "@/lib/flags";

export type ValidationIssue = { path: string; message: string };

export type ValidateResult =
  | { ok: true; report: Report; repaired: boolean }
  | { ok: false; validationErrors: ValidationIssue[] };

// Strip ```json fences if the model added them despite the JSON mime type.
function stripFences(text: string): string {
  const t = text.trim();
  const m = t.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return m ? m[1].trim() : t;
}

function parseAndValidate(
  text: string,
): { ok: true; report: Report } | { ok: false; issues: ValidationIssue[] } {
  let json: unknown;
  try {
    json = JSON.parse(stripFences(text));
  } catch {
    return {
      ok: false,
      issues: [{ path: "(root)", message: "Response was not valid JSON." }],
    };
  }

  // The model sometimes wraps the report in a single-element array.
  const candidate = Array.isArray(json) ? json[0] : json;

  const parsed = reportSchema.safeParse(candidate);
  if (!parsed.success) {
    return {
      ok: false,
      issues: parsed.error.issues.map((i) => ({
        path: i.path.join(".") || "(root)",
        message: i.message,
      })),
    };
  }
  return { ok: true, report: parsed.data };
}

// One repair pass: a cheap text-only call asking Gemini to fix the JSON to match
// the schema, without inventing new analysis content.
async function repairReportJson(
  rawText: string,
  issues: ValidationIssue[],
  model: string,
): Promise<string> {
  const ai = getGeminiClient();
  const issuesText = issues.map((i) => `- ${i.path}: ${i.message}`).join("\n");
  // When athlete ID is on, keep the attribution fields in the repair schema so a
  // repair pass preserves (not strips) subject_attribution / per-insight fields.
  const schemaText = ATHLETE_ID_ENABLED
    ? `${REPORT_SCHEMA_TEXT}\n\nThe object may also include, and you must preserve if present:\n${SUBJECT_ATTRIBUTION_SCHEMA_TEXT}`
    : REPORT_SCHEMA_TEXT;
  const prompt = `The following text was meant to be a single JSON object matching the schema below, but it failed validation. Return ONLY a corrected JSON object (a single object, not an array; no markdown; no commentary) that satisfies the schema and fixes the listed problems. Do not invent new analysis content — keep the original observations and only fix structure or fields.

## Schema
${schemaText}

## Validation errors
${issuesText}

## Original response
${rawText}`;

  const response = await withRetry(() =>
    ai.models.generateContent({
      model,
      contents: prompt,
      config: { responseMimeType: "application/json", temperature: 0 },
    }),
  );
  const text = response.text?.trim();
  if (!text) {
    throw new Error("Repair pass returned an empty response.");
  }
  return text;
}

// Validate raw model output, with a single repair pass on failure.
export async function validateReport(
  rawText: string,
  model: string,
): Promise<ValidateResult> {
  const first = parseAndValidate(rawText);
  if (first.ok) {
    return { ok: true, report: first.report, repaired: false };
  }

  let repairedText: string;
  try {
    repairedText = await repairReportJson(rawText, first.issues, model);
  } catch {
    return { ok: false, validationErrors: first.issues };
  }

  const second = parseAndValidate(repairedText);
  if (second.ok) {
    return { ok: true, report: second.report, repaired: true };
  }
  return { ok: false, validationErrors: second.issues };
}
