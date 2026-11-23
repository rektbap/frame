import { createHash } from "node:crypto";

// The exact translatable text of a report — the fields a localization replaces.
// Canonical IDs (ordinal, timestamp, confidence) are NOT here: they never change
// across locales, so they don't belong in the source fingerprint.
export type ReportSourceInsight = {
  position: string;
  event: string;
  what_happened: string;
  likely_cause: string;
  correction: string;
  drill: string;
  visibility_notes: string | null;
};

export type ReportSource = {
  summary: string;
  athlete_profile_assumption: string | null;
  overall_pattern: string;
  priority_focus: string;
  next_training_focus: string;
  caveats: string[];
  insights: ReportSourceInsight[];
};

// Deterministic fingerprint of exactly the text to be translated. A change to
// any source field yields a new hash → a new cache row, so stale translated
// advice is never served after a reanalysis or edit.
export function sourceReportHash(source: ReportSource): string {
  return createHash("sha256")
    .update(JSON.stringify(source))
    .digest("hex");
}
