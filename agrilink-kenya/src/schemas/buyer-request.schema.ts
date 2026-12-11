import { z } from "zod";

export const buyerRequestStatusSchema = z.enum(["active", "paused", "fulfilled", "expired", "deleted"]);

export const createBuyerRequestSchema = z.object({
  category_id: z.string().uuid("Valid category is required"),
  title: z.string().min(3, "Title must be at least 3 characters").max(200),
  description: z.string().max(5000).optional().nullable(),
  quantity: z.number().positive().optional().nullable(),
  quantity_unit: z.string().max(50).optional().nullable(),
  minimum_budget: z.number().nonnegative().optional().nullable(),
  maximum_budget: z.number().positive().optional().nullable(),
  county_id: z.string().uuid().optional().nullable(),
  locality: z.string().max(100).optional().nullable(),
  expires_at: z.string().datetime().refine(
    (val) => new Date(val) > new Date(),
    "Expiry date must be in the future",
  ),
}).refine(
  (data) => {
    if (data.minimum_budget !== null && data.minimum_budget !== undefined &&
        data.maximum_budget !== null && data.maximum_budget !== undefined) {
      return data.minimum_budget <= data.maximum_budget;
    }
    return true;
  },
  "Minimum budget cannot exceed maximum budget",
);

export type CreateBuyerRequestInput = z.infer<typeof createBuyerRequestSchema>;

export const updateBuyerRequestSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  description: z.string().max(5000).optional().nullable(),
  quantity: z.number().positive().optional().nullable(),
  quantity_unit: z.string().max(50).optional().nullable(),
  minimum_budget: z.number().nonnegative().optional().nullable(),
  maximum_budget: z.number().positive().optional().nullable(),
  county_id: z.string().uuid().optional().nullable(),
  locality: z.string().max(100).optional().nullable(),
  category_id: z.string().uuid().optional(),
  expires_at: z.string().datetime().optional(),
});

export type UpdateBuyerRequestInput = z.infer<typeof updateBuyerRequestSchema>;