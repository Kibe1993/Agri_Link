import { z } from "zod";

export const subscriptionPackageSchema = z.enum(["starter", "growth", "premium"]);
export const subscriptionStatusSchema = z.enum(["active", "expired", "cancelled", "suspended"]);

export const createSubscriptionSchema = z.object({
  package: subscriptionPackageSchema,
  organisation_id: z.string().uuid().optional().nullable(),
});

export type CreateSubscriptionInput = z.infer<typeof createSubscriptionSchema>;

export const subscriptionFiltersSchema = z.object({
  status: subscriptionStatusSchema.optional(),
  package: subscriptionPackageSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type SubscriptionFilters = z.infer<typeof subscriptionFiltersSchema>;