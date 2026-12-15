import { z } from "zod";

export const offeringFamilySchema = z.enum([
  "physical_product",
  "professional_service",
  "institutional_offer",
]);

export const categoryFilterSchema = z.object({
  applicable_offering_family: offeringFamilySchema.optional(),
  parent_id: z.string().uuid().optional().nullable(),
  is_active: z.boolean().optional(),
  search: z.string().max(200).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export type CategoryFilterInput = z.infer<typeof categoryFilterSchema>;