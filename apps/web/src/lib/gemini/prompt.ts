import {
  ANALYSIS_GOAL_LABELS,
  BJJ_EVENTS,
  BJJ_FAILURE_CAUSES,
  BJJ_POSITIONS,
} from "@frame/core/constants";

// Bump this whenever the prompt changes; each job stores the version that
// produced it (analysis_jobs.prompt_version).
export const PROMPT_VERSION = "v1";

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
${REPORT_SCHEMA_TEXT}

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
- Tailor the analysis to the athlete's stated goal above.`;
}
