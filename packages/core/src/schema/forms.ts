import { z } from "zod";
import { ANALYSIS_GOALS, BELT_LEVELS, GI_TYPES } from "../constants";

const GOAL_VALUES = ANALYSIS_GOALS.map((g) => g.value) as [string, ...string[]];
const GI_VALUES = GI_TYPES.map((g) => g.value) as [string, ...string[]];

// Validated server-side in the createVideo action. The file itself is uploaded
// straight to Storage from the browser; this only covers the metadata row.
export const createVideoSchema = z.object({
  videoId: z.uuid(),
  title: z.string().trim().min(1, "Add a title for this roll.").max(200),
  ext: z
    .string()
    .trim()
    .min(1)
    .max(10)
    .regex(/^[a-z0-9]+$/i, "Unsupported file extension."),
  fileSize: z.number().int().positive().nullable().optional(),
  mimeType: z.string().max(100).nullable().optional(),
  beltLevel: z.enum(BELT_LEVELS).nullable().optional(),
  giType: z.enum(GI_VALUES).nullable().optional(),
  startingPosition: z.string().trim().min(1).max(100).nullable().optional(),
  analysisGoal: z.enum(GOAL_VALUES),
  // Whether the browser captured + uploaded a thumbnail frame for this roll.
  // The server derives the storage path itself; the client only reports success.
  hasThumbnail: z.boolean().optional(),
  // Title provenance for the editable-title feature. The original selected file
  // name (kept for reference, never changed on rename), and whether the title
  // was prefilled from that filename or authored/edited by the user. The client
  // may only claim 'filename' or 'user'; 'ai' and 'legacy' are server-only.
  originalFilename: z.string().trim().max(255).nullable().optional(),
  titleSource: z.enum(["filename", "user"]).optional(),
});

export type CreateVideoInput = z.infer<typeof createVideoSchema>;
