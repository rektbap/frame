// Dev-only sample rolls for previewing the list UI without live Supabase data.
// Shaped as real VideoRow rows and run through the same `toRow` mapping the live
// screen uses, so the preview exercises the production code path — one roll per
// status, with varied belt/gi/goal metadata. NOT imported by the live screen.
import type { VideoRow } from "@frame/core/types";

import { toRow, type RollRow } from "./rows";

const sampleVideos: VideoRow[] = [
  {
    id: "fixture-completed",
    title: "Tuesday open mat — round 3",
    analysis_goal: "why_passed",
    belt_level: "blue",
    gi_type: "gi",
    thumbnail_path: null,
    created_at: "2026-11-18T19:30:00.000Z",
    analysis_jobs: [
      {
        id: "job-completed",
        status: "completed",
        started_at: "2026-11-18T19:31:00.000Z",
        error_message: null,
      },
    ],
  },
  {
    id: "fixture-processing",
    title: "No-gi sparring — white vs purple",
    analysis_goal: "what_to_focus",
    belt_level: "purple",
    gi_type: "no_gi",
    thumbnail_path: null,
    created_at: "2026-11-18T18:05:00.000Z",
    analysis_jobs: [
      {
        id: "job-processing",
        status: "processing",
        started_at: "2026-11-18T18:06:00.000Z",
        error_message: null,
      },
    ],
  },
  {
    id: "fixture-uploaded",
    title: "Comp prep — takedown entries",
    analysis_goal: "why_lost_top",
    belt_level: "brown",
    gi_type: "gi",
    thumbnail_path: null,
    created_at: "2026-11-18T12:00:00.000Z",
    analysis_jobs: [],
  },
  {
    id: "fixture-failed",
    title: "Back-take drilling clip",
    analysis_goal: "general_review",
    belt_level: null,
    gi_type: "no_gi",
    thumbnail_path: null,
    created_at: "2026-11-17T21:45:00.000Z",
    analysis_jobs: [
      {
        id: "job-failed",
        status: "failed",
        started_at: "2026-11-17T21:46:00.000Z",
        error_message: "Analysis failed — the video was too dark to review.",
      },
    ],
  },
];

export const fixtureRows: RollRow[] = sampleVideos.map(toRow);
