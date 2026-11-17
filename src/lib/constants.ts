// Shared, app-controlled value sets. These mirror the CHECK constraints in
// supabase/migrations/0001_init.sql. Zod schemas and forms reuse them.

export const ANALYSIS_GOALS = [
  { value: "general_review", label: "General roll review" },
  { value: "why_passed", label: "Why did I get passed?" },
  { value: "why_lost_top", label: "Why did I lose top position?" },
  { value: "why_submission_failed", label: "Why did my submission fail?" },
  { value: "what_to_focus", label: "What should I focus on?" },
] as const;

export type AnalysisGoal = (typeof ANALYSIS_GOALS)[number]["value"];

export const ANALYSIS_GOAL_LABELS: Record<string, string> = Object.fromEntries(
  ANALYSIS_GOALS.map((g) => [g.value, g.label]),
);

export const BELT_LEVELS = [
  "white",
  "blue",
  "purple",
  "brown",
  "black",
] as const;
export type BeltLevel = (typeof BELT_LEVELS)[number];

export const GI_TYPES = [
  { value: "gi", label: "Gi" },
  { value: "no_gi", label: "No-gi" },
] as const;
export type GiType = (typeof GI_TYPES)[number]["value"];

// BJJ position taxonomy (from CLAUDE.md). Used for the optional "starting
// position" field on upload and, later, for validating model report output.
export const BJJ_POSITIONS = [
  "standing",
  "closed guard",
  "open guard",
  "half guard",
  "butterfly guard",
  "seated guard",
  "headquarters",
  "side control",
  "knee on belly",
  "mount",
  "back control",
  "turtle",
  "front headlock",
  "leg entanglement",
  "scramble",
  "reset / unclear",
] as const;
export type BjjPosition = (typeof BJJ_POSITIONS)[number];

export const BJJ_EVENTS = [
  "guard pass",
  "sweep",
  "submission attempt",
  "escape",
  "reversal",
  "back take",
  "takedown",
  "failed takedown",
  "guard recovery",
  "control loss",
  "dominant position established",
  "reset",
  "unclear",
] as const;
export type BjjEvent = (typeof BJJ_EVENTS)[number];

export const BJJ_FAILURE_CAUSES = [
  "lost inside position",
  "accepted crossface",
  "flattened shoulders",
  "weak frames",
  "poor head position",
  "exposed back",
  "poor hip angle",
  "overextended arm",
  "weak grip fighting",
  "lost knee-elbow connection",
  "failed to control distance",
  "poor weight distribution",
  "rushed transition",
  "failed to stabilize position",
  "unclear due to visibility",
] as const;
export type BjjFailureCause = (typeof BJJ_FAILURE_CAUSES)[number];

export const VIDEO_STATUSES = [
  "uploaded",
  "processing",
  "completed",
  "failed",
] as const;
export type VideoStatus = (typeof VIDEO_STATUSES)[number];

export const INSIGHT_RATINGS = [
  { value: "useful", label: "Useful" },
  { value: "somewhat_useful", label: "Somewhat useful" },
  { value: "wrong", label: "Wrong" },
  { value: "unclear", label: "Unclear" },
] as const;
export type InsightRating = (typeof INSIGHT_RATINGS)[number]["value"];
