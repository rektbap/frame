import { z } from "zod";

// Athlete-identification input — the uploader's HINT about which grappler they
// are. A human cue, never verified identity or person-tracking. Shared by the
// server action that persists it and the per-job immutable snapshot.

export const IDENTITY_MODES = ["frame_anchor", "description", "general"] as const;
export type AthleteIdentityMode = (typeof IDENTITY_MODES)[number];

export const DESCRIPTION_MAX = 200;
export const DESCRIPTION_MIN = 5;
// Generous upper bound (24h) so Infinity / NaN are rejected while any real
// timestamp passes; the exact "within video duration" check is done server-side.
const MAX_ANCHOR_SECONDS = 86_400;

const normCoord = z.number().min(0).max(1);

export const athleteIdentitySchema = z
  .object({
    mode: z.enum(IDENTITY_MODES),
    anchorSeconds: z.number().min(0).max(MAX_ANCHOR_SECONDS).nullish(),
    anchorXNorm: normCoord.nullish(),
    anchorYNorm: normCoord.nullish(),
    description: z.string().trim().max(DESCRIPTION_MAX).nullish(),
  })
  // frame_anchor needs the full anchor triple.
  .refine(
    (v) =>
      v.mode !== "frame_anchor" ||
      (v.anchorSeconds != null && v.anchorXNorm != null && v.anchorYNorm != null),
    {
      message: "frame_anchor requires anchorSeconds, anchorXNorm and anchorYNorm",
      path: ["anchorSeconds"],
    },
  )
  // description mode needs a usable clothing/position description.
  .refine(
    (v) =>
      v.mode !== "description" ||
      (v.description?.trim().length ?? 0) >= DESCRIPTION_MIN,
    {
      message: `description mode requires a description of at least ${DESCRIPTION_MIN} characters`,
      path: ["description"],
    },
  );

export type AthleteIdentityInput = z.infer<typeof athleteIdentitySchema>;
