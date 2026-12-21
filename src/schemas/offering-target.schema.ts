import { z } from "zod";

export const offeringCategorySchema = z.enum(["listings", "services", "institutions"]);

export const offeringTargetRefSchema = z.object({
  category: offeringCategorySchema,
  offeringId: z.string().uuid(),
});

export type OfferingTargetRefInput = z.infer<typeof offeringTargetRefSchema>;

export const categoryParamSchema = z.object({
  category: offeringCategorySchema,
  offeringId: z.string().uuid(),
});