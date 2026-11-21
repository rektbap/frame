// Shared row shapes for the videos + embedded jobs read on the dashboard.
// No generated DB types yet, so these describe just the columns we select.

export type JobRow = {
  id: string;
  status: string;
  started_at: string;
  error_message: string | null;
};

export type VideoRow = {
  id: string;
  title: string;
  analysis_goal: string;
  belt_level: string | null;
  gi_type: string | null;
  thumbnail_path: string | null;
  created_at: string;
  analysis_jobs: JobRow[];
};

// Lightweight roll_tags shape the dashboard + report UI read (the full row has
// more columns). Only reliable (high/medium) tags reach the UI.
export type RollTagLite = {
  video_id: string;
  category: "position" | "technique";
  slug: string;
  confidence: "high" | "medium" | "low";
  evidence_seconds: number | null;
};

// The user-visible tag after edits: an AI tag (kept/hidden) or a user-added
// taxonomy/custom tag. `key` is the normalized identity used for filter/dedup
// (canonical slug, or a normalized custom label); `slug` is null for custom.
export type EffectiveTagLite = {
  category: "position" | "technique";
  key: string;
  slug: string | null;
  label: string;
  evidence_seconds: number | null;
  source: "ai" | "user";
};

// A distinct effective tag present in the user's library, with how many of their
// rolls contain it — used to populate the dashboard filter menus.
export type TagFilterOption = { key: string; label: string; count: number };
