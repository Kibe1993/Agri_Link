import { z } from "zod";

export const nlSearchInputSchema = z.object({
  phrase: z.string().min(1).max(500),
});

export const nlInterpretationResponseSchema = z.object({
  interpretedFilters: z.record(z.string(), z.unknown()),
  confidence: z.number().min(0).max(1),
  fallbackUsed: z.boolean(),
  ambiguities: z.array(
    z.object({
      field: z.string(),
      matches: z.array(
        z.object({
          id: z.string(),
          name: z.string(),
        }),
      ),
    }),
  ),
});

export type NLSearchInput = z.infer<typeof nlSearchInputSchema>;
export type NLInterpretationResponse = z.infer<typeof nlInterpretationResponseSchema>;