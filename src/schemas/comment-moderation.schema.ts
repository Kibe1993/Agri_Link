import { z } from "zod";

export const moderationDecisionSchema = z.object({
  action: z.enum(["hide", "remove", "restore"]),
  reason: z.string().min(1).max(1000),
});

export const reportQueueQuerySchema = z.object({
  status: z.enum(["open", "assigned", "resolved", "dismissed"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export type ModerationDecisionInput = z.infer<typeof moderationDecisionSchema>;
export type ReportQueueQueryInput = z.infer<typeof reportQueueQuerySchema>;