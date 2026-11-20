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
