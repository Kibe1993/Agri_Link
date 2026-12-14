import { z } from "zod";

export const recommendationWeightKeySchema = z.enum([
  "category_match",
  "geographic_relevance",
  "attribute_compatibility",
  "price_compatibility",
  "listing_freshness",
  "seller_reliability",
]);

export const recommendationParamsSchema = z.object({
  categoryId: z.string().uuid().optional(),
  subcategoryId: z.string().uuid().optional(),
  attributes: z.record(z.string(), z.unknown()).optional(),
  minPrice: z.number().nonnegative().optional(),
  maxPrice: z.number().nonnegative().optional(),
  locationId: z.string().uuid().optional(),
  radiusKm: z.number().positive().max(500).optional(),
  originLat: z.number().min(-90).max(90).optional(),
  originLng: z.number().min(-180).max(180).optional(),
  buyerProfileId: z.string().uuid().optional(),
  excludeListingIds: z.array(z.string().uuid()).optional(),
  limit: z.number().int().positive().max(100).optional(),
  offset: z.number().int().nonnegative().optional(),
});

export const recommendationFeedbackSchema = z.object({
  feedbackType: z.enum(["dismissed", "not_relevant", "useful"]),
});

export const weightUpdateSchema = z.object({
  weight_key: recommendationWeightKeySchema,
  weight_value: z.number().min(0).max(100),
});

export const weightUpdateArraySchema = z.array(weightUpdateSchema).refine(
  (weights) => {
    const sum = weights.reduce((acc, w) => acc + w.weight_value, 0);
    return Math.abs(sum - 100) < 0.01;
  },
  { message: "Weights must sum to 100" },
);