import { z } from "zod";

export const createCommentReportSchema = z.object({
  reason: z.enum([
    "unrelated_advertisement",
    "spam",
    "fraudulent_promotion",
    "harassment",
    "abuse",
    "misleading_information",
    "inappropriate_content",
    "other",
  ]),
  description: z.string().max(1000).optional(),
});

export type CreateCommentReportInput = z.infer<typeof createCommentReportSchema>;