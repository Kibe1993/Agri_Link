import { z } from "zod";

export const reactionSchema = z.object({
  reaction: z.enum(["like", "dislike"]).nullable(),
});

export type ReactionInput = z.infer<typeof reactionSchema>;