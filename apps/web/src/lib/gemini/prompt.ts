import {
  ANALYSIS_GOAL_LABELS,
  BJJ_EVENTS,
  BJJ_FAILURE_CAUSES,
  BJJ_POSITIONS,
} from "@frame/core/constants";
import { POSITION_SLUGS, TECHNIQUE_SLUGS } from "@frame/core/taxonomy/tags";
import { TITLE_MAX } from "@frame/core/schema/titles";
import { TAGS_ENABLED, LIBRARY_EDITING, ATHLETE_ID_ENABLED } from "@/lib/flags";

// Bump this whenever the prompt changes; each job stores the version that
// produced it (analysis_jobs.prompt_version). The tag-capable builder is "v2";
// with the flag off the prompt is byte-for-byte the original "v1". "v3" adds the
// suggested roll title (library editing) on top of tags. "v4" adds athlete
// identification / subject attribution on top.
export const PROMPT_VERSION = ATHLETE_ID_ENABLED
  ? "v4"
  : LIBRARY_EDITING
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

// Athlete-identification attribution fields (athlete ID feature). Documented
// separately so they are only injected when the flag is on — the base schema and
// the flag-off prompt stay byte-for-byte unchanged.
export const SUBJECT_ATTRIBUTION_SCHEMA_TEXT = `"subject_attribution": {
    "mode": "frame_anchor | description | general — echo the identification mode you were given",
    "status": "supported | uncertain | unavailable — whether you could reliably follow the selected athlete across the clip",
    "observed_cues": "string | null — the visual cues (clothing, position) you used to follow them; null if you could not",
    "limitations": ["string — reasons attribution was limited (occlusion, similar uniforms, camera cuts); [] if none"]
  }

Also add to EVERY insight object two fields:
      "perspective": "user | opponent | neutral — whose action this moment describes",
      "attribution_status": "supported | uncertain | unavailable — how reliably this moment is tied to the selected athlete"`;

// Per-job identity hint passed into the analysis prompt. A human-provided cue,
// never verified identity. Undefined ⇒ no identification section (legacy rolls,
// flag off).
export type IdentityPromptInput = {
  mode: "frame_anchor" | "description" | "general";
  description?: string | null;
  anchorSeconds?: number | null;
  anchorXNorm?: number | null;
  anchorYNorm?: number | null;
  hasReferenceFrame?: boolean;
};

function fmtTime(seconds: number | null | undefined): string {
  if (seconds == null || !Number.isFinite(seconds)) return "the selected moment";
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function bulletList(items: readonly string[]): string {
  return items.map((i) => `- ${i}`).join("\n");
}

export function buildAnalysisPrompt(input: {
  goal: string;
  beltLevel?: string | null;
  giType?: string | null;
  startingPosition?: string | null;
  identity?: IdentityPromptInput;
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

  // Athlete identification (flag-gated, and only when this job carries an
  // identity hint). In general mode there is no personal perspective; with an
  // anchor/description the section names exactly who the uploader is.
  const identity = ATHLETE_ID_ENABLED ? input.identity : undefined;
  const isGeneral = identity?.mode === "general";
  const perspectiveClause = isGeneral
    ? ""
    : " from the perspective of the athlete who uploaded it";

  const identitySection = !identity
    ? ""
    : isGeneral
      ? `

## General review — do NOT attribute to a person
The uploader asked for a GENERAL review and did NOT identify themselves. Describe positions, events and techniques NEUTRALLY. Do not write "you", do not imply which grappler is the viewer, and do not attribute any mistake, correction or drill to a specific grappler.
Set every insight's "perspective" to "neutral" and "attribution_status" to "unavailable", and set:
"subject_attribution": { "mode": "general", "status": "unavailable", "observed_cues": null, "limitations": [] }`
      : `

## Who to coach — subject attribution (REQUIRED)
This video has MORE THAN ONE grappler. Address all personal coaching to ONE of them — the uploader, identified below. This is a human-provided hint, NOT verified identity, and NOT automatic person-tracking.

The uploader is identified by:${
          identity.hasReferenceFrame
            ? `\n- A reference still marked with a bright ring around the uploader (near ${fmtTime(identity.anchorSeconds)}) is attached as the FIRST image, before the video. Use it ONLY as a starting visual cue — it is not proof the same person was followed across the clip.`
            : ""
        }${
          identity.mode === "frame_anchor" && identity.anchorXNorm != null
            ? `\n- Selected at ${fmtTime(identity.anchorSeconds)}, at normalized position x=${identity.anchorXNorm.toFixed(2)}, y=${(identity.anchorYNorm ?? 0).toFixed(2)} of the frame (0,0 = top-left, 1,1 = bottom-right), in the video's own pixels.`
            : ""
        }${
          identity.description?.trim()
            ? `\n- The uploader describes themselves as: "${identity.description.trim()}".`
            : ""
        }

Rules:
- The uploader is the athlete at that anchor/description — NOT automatically whoever is on top, in the dominant position, or the one who loses a technique.
- Do NOT lock identity to a side of the mat or a top/bottom position: grapplers swap positions and the camera moves. Re-check who is who at each moment using clothing and body continuity, and only when the evidence is sufficient.
- Attribute each personal mistake, correction, drill, the summary and priority_focus to that SAME athlete (perspective "user"). The opponent's actions are context (perspective "opponent"), never the uploader's errors.
- When you cannot reliably tell which grappler is the uploader at a moment, set that insight's attribution_status to "uncertain" and give only a NEUTRAL observation (perspective "neutral") — no personal diagnosis at that moment.
- If you cannot follow the uploader at all, set subject_attribution.status to "uncertain" or "unavailable", do NOT produce user-specific summary / priority_focus / drills, and do not force 3 personal insights. Keep only neutral, clearly-visible event descriptions.
- Never identify anyone by face, name, nationality or gender.

Add to the SAME JSON object:
${SUBJECT_ATTRIBUTION_SCHEMA_TEXT}`;

  return `You are a conservative Brazilian jiu-jitsu (BJJ) video reviewer. Analyze the attached video as a single BJJ sparring round (a "roll")${perspectiveClause}.

Return JSON ONLY — a single JSON object (not an array), no markdown, no code fences, no commentary outside the JSON.

## The athlete's goal for this review
${goalLabel}

## Athlete-provided context
${metadataBlock}

## What to produce
Identify ONLY the 3 highest-leverage moments that most changed the round. Return exactly 3 insights UNLESS the video is too short or too unclear to support 3 — then return fewer (0-3) and explain why in "caveats". Do not pad to reach 3.

Use approximate timestamps from the video's own clock (e.g. "1:12"). Classify each moment's position and event using ONLY the taxonomies below. For "likely_cause", prefer a term from the failure-cause list when one fits; otherwise describe the cause in the same conservative style.

## Output JSON schema
${REPORT_SCHEMA_TEXT}${TAGS_ENABLED ? '\n\nThe SAME JSON object must also include a top-level "detected_tags" array — see "Full-roll tags" below.' : ""}${LIBRARY_EDITING ? '\n\nThe SAME JSON object must also include top-level "suggested_title", "title_supported", and "title_rationale" — see "Roll title" below.' : ""}${identity ? '\n\nThe SAME JSON object must also include a top-level "subject_attribution" object, and each insight must include "perspective" and "attribution_status" — see the identification section below.' : ""}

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
- Tailor the analysis to the athlete's stated goal above.${tagSection}${titleSection}${identitySection}`;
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
