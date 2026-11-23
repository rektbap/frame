import {
  ANALYSIS_GOAL_LABELS,
  BJJ_EVENTS,
  BJJ_FAILURE_CAUSES,
  BJJ_POSITIONS,
} from "@frame/core/constants";
import { POSITION_SLUGS, TECHNIQUE_SLUGS } from "@frame/core/taxonomy/tags";
import { TITLE_MAX } from "@frame/core/schema/titles";
import { TAGS_ENABLED, LIBRARY_EDITING } from "@/lib/flags";

// Bump this whenever the prompt changes; each job stores the version that
// produced it (analysis_jobs.prompt_version). The tag-capable builder is "v2";
// with the flag off the prompt is byte-for-byte the original "v1". "v3" adds the
// suggested roll title (library editing) on top of tags.
export const PROMPT_VERSION = LIBRARY_EDITING
  ? "v3"
  : TAGS_ENABLED
    ? "v2"
    : "v1";

// Shape of one full-roll library tag (detected_tags). Kept separate from the
// report schema + repair pass so tag wording never affects report validation.
export const TAG_SCHEMA_TEXT = `"detected_tags": [
    {
      "category": "position | technique",
      "slug": "string — EXACTLY one slug from the lists below",
      "confidence": "high | medium | low",
      "evidence_seconds": "integer | null — whole seconds from the start of THIS video where it is visible; null if not locatable",
      "evidence_note": "string | null — one short concrete visual observation"
    }
  ]`;

// Shared by the analysis prompt and the repair pass so they never drift.
export const REPORT_SCHEMA_TEXT = `{
  "summary": "string — 1-3 sentences on what happened in the round overall",
  "athlete_profile_assumption": "string | null — only if the video supports a guess about the athlete's style or level; otherwise null",
  "overall_pattern": "string — the recurring theme across the round",
  "priority_focus": "string — the single most important thing to fix",
  "insights": [
    {
      "timestamp": "string — approximate, e.g. 0:45",
      "position": "string — from the Positions taxonomy",
      "event": "string — from the Events taxonomy",
      "what_happened": "string — factual, specific to this moment",
      "likely_cause": "string — likely technical cause (prefer a failure-cause term)",
      "correction": "string — one concrete correction",
      "drill": "string — one specific drill to work it",
      "confidence": "low | medium | high",
      "visibility_notes": "string | null — note when camera angle or visibility limits certainty"
    }
  ],
  "next_training_focus": "string — one clear focus for next class",
  "caveats": ["string — visibility/quality caveats; include at least one when visibility is poor"]
}`;

function bulletList(items: readonly string[]): string {
  return items.map((i) => `- ${i}`).join("\n");
}

export function buildAnalysisPrompt(input: {
  goal: string;
  beltLevel?: string | null;
  giType?: string | null;
  startingPosition?: string | null;
}): string {
  const goalLabel = ANALYSIS_GOAL_LABELS[input.goal] ?? "general roll review";

  const metadata: string[] = [];
  if (input.beltLevel) metadata.push(`- Belt level: ${input.beltLevel}`);
  if (input.giType) {
    metadata.push(`- Gi or no-gi: ${input.giType === "no_gi" ? "no-gi" : "gi"}`);
  }
  if (input.startingPosition) {
    metadata.push(`- Starting position: ${input.startingPosition}`);
  }
  const metadataBlock = metadata.length > 0 ? metadata.join("\n") : "- None provided.";

  const tagSection = TAGS_ENABLED
    ? `

## Full-roll tags — "detected_tags" (separate from the 3 insights above)
In the SAME JSON object, add a "detected_tags" array indexing every position and technique you can actually SEE anywhere across the whole video — not only the 3 moments above. This is a library index and is INDEPENDENT of the coaching insights: it must not change which 3 insights you chose.

Each item:
${TAG_SCHEMA_TEXT}

Allowed position slugs (use these exact strings, nothing else):
${bulletList(POSITION_SLUGS)}

Allowed technique slugs (use these exact strings, nothing else):
${bulletList(TECHNIQUE_SLUGS)}

detected_tags rules:
- Use ONLY the slugs listed above. If an observation does not match a listed slug, omit it — never invent a slug.
- Tagging a technique means it was attempted or visibly occurred; it does NOT claim it succeeded. Do not tag an outcome you cannot see.
- List each distinct position/technique once. Pick its clearest moment for evidence_seconds.
- evidence_seconds is a whole number of seconds from the START of this video, or null if you cannot locate it. Never guess a time.
- Do not infer who the uploader is or attribute a tag to a specific person.
- Zero tags is acceptable. Do not pad the list.`
    : "";

  const titleSection = LIBRARY_EDITING
    ? `

## Roll title — "suggested_title" (separate from the report and tags)
In the SAME JSON object, add a short, factual library title that names what this roll was mostly about:
- "suggested_title": string, at most ${TITLE_MAX} characters. Name the roll by the dominant position/technique battle across the WHOLE round (e.g. "Half guard retention vs knee-cut pressure", "Closed guard armbar hunting", "Back-take scrambles from turtle"). Use neutral BJJ vocabulary.
- "title_supported": boolean — true only if the footage clearly supports this title; false if it is too unclear to name confidently.
- "title_rationale": string — one short clause on the recurring pattern you named it for.

suggested_title rules:
- Base it on the OVERALL roll, not a single fabricated detail. Do not invent a submission, sweep, or outcome you cannot actually see.
- Do not attribute anything to a named person or guess who the uploader is.
- Do not use generic names like "BJJ sparring", "Training session", or "Roll". If you cannot name it specifically, set "title_supported" to false.
- Keep it under ${TITLE_MAX} characters.`
    : "";

  return `You are a conservative Brazilian jiu-jitsu (BJJ) video reviewer. Analyze the attached video as a single BJJ sparring round (a "roll") from the perspective of the athlete who uploaded it.

Return JSON ONLY — a single JSON object (not an array), no markdown, no code fences, no commentary outside the JSON.

## The athlete's goal for this review
${goalLabel}

## Athlete-provided context
${metadataBlock}

## What to produce
Identify ONLY the 3 highest-leverage moments that most changed the round. Return exactly 3 insights UNLESS the video is too short or too unclear to support 3 — then return fewer (0-3) and explain why in "caveats". Do not pad to reach 3.

Use approximate timestamps from the video's own clock (e.g. "1:12"). Classify each moment's position and event using ONLY the taxonomies below. For "likely_cause", prefer a term from the failure-cause list when one fits; otherwise describe the cause in the same conservative style.

## Output JSON schema
${REPORT_SCHEMA_TEXT}${TAGS_ENABLED ? '\n\nThe SAME JSON object must also include a top-level "detected_tags" array — see "Full-roll tags" below.' : ""}${LIBRARY_EDITING ? '\n\nThe SAME JSON object must also include top-level "suggested_title", "title_supported", and "title_rationale" — see "Roll title" below.' : ""}

## Positions taxonomy
${bulletList(BJJ_POSITIONS)}

## Events taxonomy
${bulletList(BJJ_EVENTS)}

## Common failure causes
${bulletList(BJJ_FAILURE_CAUSES)}

## Rules
- Do not invent grips, submissions, positions, or outcomes. Only describe what is visible.
- If something is unclear, say it is unclear (use "reset / unclear" or "unclear", and note it in visibility_notes/caveats).
- Focus on actionable coaching feedback tied to a specific moment, not generic commentary.
- Prefer "likely" language when uncertain. Do not claim certainty when visibility is poor.
- Do not overpraise the athlete. Be direct and technical.
- Use BJJ-specific vocabulary appropriate for a blue/purple belt hobbyist.
- Tailor the analysis to the athlete's stated goal above.${tagSection}${titleSection}`;
}

// Standalone tag-only prompt for backfilling existing rolls ("Generate tags"):
// indexes positions/techniques across the whole video WITHOUT regenerating the
// coaching report.
export function buildTagOnlyPrompt(): string {
  return `You are a conservative Brazilian jiu-jitsu (BJJ) video reviewer. Watch the attached video — a single sparring round (a "roll") — and index the positions and techniques you can actually SEE across the whole video.

Return JSON ONLY — a single JSON object (no markdown, no commentary) of the form:
{
  ${TAG_SCHEMA_TEXT}
}

Allowed position slugs (use these exact strings, nothing else):
${bulletList(POSITION_SLUGS)}

Allowed technique slugs (use these exact strings, nothing else):
${bulletList(TECHNIQUE_SLUGS)}

Rules:
- Use ONLY the slugs listed above. If an observation does not match a listed slug, omit it — never invent a slug.
- Tagging a technique means it was attempted or visibly occurred; it does NOT claim it succeeded. Do not tag an outcome you cannot see.
- List each distinct position/technique once. Pick its clearest moment for evidence_seconds.
- evidence_seconds is a whole number of seconds from the START of this video, or null if you cannot locate it. Never guess a time.
- Do not infer who the uploader is or attribute a tag to a specific person.
- Zero tags is acceptable. Do not pad the list.`;
}
