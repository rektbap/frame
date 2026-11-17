import { z } from "zod";
import { INSIGHT_RATINGS } from "@/lib/constants";

const RATING_VALUES = INSIGHT_RATINGS.map((r) => r.value) as [
  string,
  ...string[],
];

export const feedbackSchema = z.object({
  insightId: z.uuid(),
  rating: z.enum(RATING_VALUES),
  comment: z.string().trim().max(1000).nullish(),
});

export type FeedbackInput = z.infer<typeof feedbackSchema>;
