// SERVER-ONLY. Text-only French translation of an existing, completed report.
// Never re-sends the video to Gemini, never mutates the canonical report/insights
// rows, and never changes a completed job's status. Results are cached per
// (report, locale, source fingerprint) in analysis_report_localizations.

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getGeminiClient, withRetry } from "@/lib/gemini/analyze";
import {
  sourceReportHash,
  type ReportSource,
  type ReportSourceInsight,
} from "@/lib/report-localization/hash";

export const TRANSLATION_PROMPT_VERSION = "fr-translate-v3";
const TRANSLATION_MODEL = "gemini-flash-latest";
const TRANSLATION_TIMEOUT_MS = 20_000;

export type TranslatedReport = {
  summary: string;
  athlete_profile_assumption: string | null;
  overall_pattern: string;
  priority_focus: string;
  next_training_focus: string;
  caveats: string[];
  insights: ReportSourceInsight[];
};

export type TranslationResult =
  | { status: "ready"; report: TranslatedReport }
  | { status: "failed" };

// French BJJ terminology the model must follow (from the project glossary). Tag
// IDs stay canonical; this guides the prose only.
const GLOSSARY = `- roll / sparring round → "round"
- guard → "garde"; closed/open/half guard → "garde fermée / ouverte", "demi-garde"
- guard pass → "passage de garde"; knee cut → "knee cut"; knee shield → "knee shield" (loanwords kept)
- sweep → "renversement"; back take → "prise de dos"; mount → "montée"
- side control → "contrôle latéral"; back control → "contrôle du dos"
- submission → "soumission"; escape → "sortie de position"
- frame / inside frames → "frame" / "frames intérieurs"; underhook → "underhook"; crossface → "crossface"; scramble → "scramble"; gi → "gi"; no-gi → "no-gi"
- key moment → "moment clé"; priority focus → "priorité"; drill → "exercice"
- "got flattened" → "s'est retrouvé à plat sous la pression"; "reestablish the elbow-knee connection" → "retrouvez la connexion coude-genou"
- uncertainty: "likely" → "probablement", "appears / seems" → "semble", "may" → "pourrait"
- "it is unclear whether…" → "les images ne permettent pas de déterminer si…"`;

const insightSchema = z.object({
  position: z.string().min(1),
  event: z.string().min(1),
  what_happened: z.string().min(1),
  likely_cause: z.string().min(1),
  correction: z.string().min(1),
  drill: z.string().min(1),
  visibility_notes: z.string().nullish(),
});

const translatedSchema = z.object({
  summary: z.string().min(1),
  athlete_profile_assumption: z.string().nullish(),
  overall_pattern: z.string().min(1),
  priority_focus: z.string().min(1),
  next_training_focus: z.string().min(1),
  caveats: z.array(z.string()).nullish(),
  insights: z.array(insightSchema),
});

function stripFences(text: string): string {
  const t = text.trim();
  const m = t.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return m ? m[1].trim() : t;
}

function buildPrompt(source: ReportSource): string {
  return `You are a specialist Brazilian jiu-jitsu translator writing for practitioners in France. Translate the following structured roll-review from English into natural, idiomatic French (fr-FR, mat/gym language), addressing the reader with vouvoiement. The French must read like a French coach wrote it, not like a literal translation — but it must never add, drop, or soften any technical content.

Rules:
- Return ONLY a JSON object with the SAME keys and structure as the input. No markdown, no commentary.
- Translate the prose of every string field into fluent French. Keep the "insights" array the same length and order.
- Preserve the meaning exactly: positions, techniques, athlete roles (top/bottom), chronology, and event outcomes. Do not turn a failed action into a successful one, and never make an observation sound more certain than the source.
- Keep every uncertainty qualifier: "likely" → "probablement", "appears / seems" → "semble", "may" → "pourrait". Keep the distinction between an observed fact, a supposed cause, and a suggested fix.
- Preserve EXACTLY which grappler each statement is about: if the English addresses the uploader (second person), keep it addressed to the uploader (vouvoiement); if it is a neutral observation of the action, keep it neutral. Never introduce personal attribution that is not in the source.
- Do not invent techniques, grips, positions or outcomes that are not in the source.
- Never translate or alter user-authored content (titles, custom tags, outfit descriptions), identifiers, canonical tags, JSON keys, athlete references, or timecodes.
- Use the BJJ terminology below; keep recognised loanwords as-is.

## French BJJ glossary
${GLOSSARY}

## Input JSON
${JSON.stringify(source)}`;
}

// Parse + validate a model response against the source shape. Rejects a
// mismatched insight count so a malformed translation is never displayed.
function parseTranslated(
  text: string,
  expectedInsights: number,
): TranslatedReport | null {
  let json: unknown;
  try {
    json = JSON.parse(stripFences(text));
  } catch {
    return null;
  }
  const candidate = Array.isArray(json) ? json[0] : json;
  const parsed = translatedSchema.safeParse(candidate);
  if (!parsed.success) return null;
  if (parsed.data.insights.length !== expectedInsights) return null;
  return {
    summary: parsed.data.summary,
    athlete_profile_assumption: parsed.data.athlete_profile_assumption ?? null,
    overall_pattern: parsed.data.overall_pattern,
    priority_focus: parsed.data.priority_focus,
    next_training_focus: parsed.data.next_training_focus,
    caveats: parsed.data.caveats ?? [],
    insights: parsed.data.insights.map((i) => ({
      position: i.position,
      event: i.event,
      what_happened: i.what_happened,
      likely_cause: i.likely_cause,
      correction: i.correction,
      drill: i.drill,
      visibility_notes: i.visibility_notes ?? null,
    })),
  };
}

async function translateReportText(
  source: ReportSource,
): Promise<TranslatedReport | null> {
  const ai = getGeminiClient();
  try {
    const response = await withRetry(() =>
      ai.models.generateContent({
        model: TRANSLATION_MODEL,
        contents: buildPrompt(source),
        config: { responseMimeType: "application/json", temperature: 0 },
      }),
    );
    const text = response.text?.trim();
    if (!text) return null;
    return parseTranslated(text, source.insights.length);
  } catch {
    return null;
  }
}

// Authorize ownership, assemble the source text, check the cache, and translate
// on a miss. `fr` is the only non-canonical locale (English is the source), so
// this always targets French. Owner RLS enforces access on every read/write.
export async function getOrCreateReportTranslation(
  reportId: string,
): Promise<TranslationResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { status: "failed" };

  const { data: report } = await supabase
    .from("analysis_reports")
    .select(
      "id, summary, athlete_profile_assumption, overall_pattern, priority_focus, next_training_focus, caveats",
    )
    .eq("id", reportId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!report) return { status: "failed" };

  const { data: insightRows } = await supabase
    .from("report_insights")
    .select(
      "ordinal, position, event, what_happened, likely_cause, correction, drill, visibility_notes",
    )
    .eq("report_id", reportId)
    .order("ordinal", { ascending: true });

  const source: ReportSource = {
    summary: report.summary as string,
    athlete_profile_assumption:
      (report.athlete_profile_assumption as string | null) ?? null,
    overall_pattern: report.overall_pattern as string,
    priority_focus: report.priority_focus as string,
    next_training_focus: report.next_training_focus as string,
    caveats: (report.caveats as string[] | null) ?? [],
    insights: (insightRows ?? []).map((r) => ({
      position: r.position as string,
      event: r.event as string,
      what_happened: r.what_happened as string,
      likely_cause: r.likely_cause as string,
      correction: r.correction as string,
      drill: r.drill as string,
      visibility_notes: (r.visibility_notes as string | null) ?? null,
    })),
  };

  const hash = sourceReportHash(source);

  // Cache hit: the exact source has already been translated and stored.
  const { data: cached } = await supabase
    .from("analysis_report_localizations")
    .select("translated_report, status")
    .eq("report_id", reportId)
    .eq("locale", "fr")
    .eq("source_hash", hash)
    .maybeSingle();
  if (cached?.status === "ready" && cached.translated_report) {
    return {
      status: "ready",
      report: cached.translated_report as TranslatedReport,
    };
  }

  // Miss: translate (bounded so a slow call never hangs the page render).
  const translated = await Promise.race([
    translateReportText(source),
    new Promise<null>((resolve) =>
      setTimeout(() => resolve(null), TRANSLATION_TIMEOUT_MS),
    ),
  ]);
  if (!translated) return { status: "failed" };

  // Store for next time. The unique (report_id, locale, source_hash) index makes
  // this an idempotent upsert, so concurrent requests can't create duplicates.
  await supabase.from("analysis_report_localizations").upsert(
    {
      report_id: reportId,
      user_id: user.id,
      locale: "fr",
      source_hash: hash,
      translated_report: translated,
      model_name: TRANSLATION_MODEL,
      prompt_version: TRANSLATION_PROMPT_VERSION,
      status: "ready",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "report_id,locale,source_hash" },
  );

  return { status: "ready", report: translated };
}
