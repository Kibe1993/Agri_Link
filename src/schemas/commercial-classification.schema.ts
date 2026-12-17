import { z } from "zod";
import { postingActivitySchema } from "@/schemas/unified-profile.schema";

export const classificationPreviewSchema = z.object({
  category_id: z.string().uuid("Valid category required"),
  activity: postingActivitySchema,
  title: z.string().max(200).optional(),
  description: z.string().max(5000).optional(),
  price: z.number().min(0).optional(),
});

export type ClassificationPreviewInput = z.infer<typeof classificationPreviewSchema>;

export const reclassifySchema = z.object({
  category_id: z.string().uuid("Valid category required"),
  activity: postingActivitySchema,
  title: z.string().min(3).max(200),
  description: z.string().max(5000).optional().nullable(),
});

export type ReclassifyInput = z.infer<typeof reclassifySchema>;