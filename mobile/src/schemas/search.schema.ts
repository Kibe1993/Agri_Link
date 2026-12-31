import { z } from "zod";

export const sortOptionSchema = z.enum(["recent", "price_low", "price_high", "relevant", "featured"]).default("recent");

export const searchParamsSchema = z
  .object({
    q: z.string().max(200).optional(),
    listingType: z.enum(["produce", "products", "services", "finance"]).optional(),
    category: z.string().uuid().optional(),
    subcategory: z.string().uuid().optional(),
    county: z.string().uuid().optional(),
    locality: z.string().max(100).optional(),
    minPrice: z.coerce.number().nonnegative().optional(),
    maxPrice: z.coerce.number().positive().optional(),
    sellerType: z.enum(["individual", "business", "service_provider"]).optional(),
    condition: z.enum(["new", "used", "refurbished", "not_applicable"]).optional(),
    sort: sortOptionSchema.optional(),
    page: z.coerce.number().int().positive().default(1),
    pageSize: z.coerce.number().int().positive().max(50).default(20),
    attributes: z.record(z.string(), z.unknown()).optional(),
    preferences: z.record(z.string(), z.unknown()).optional(),
    radius_km: z.coerce.number().int().min(1).max(500).optional(),
    lat: z.coerce.number().min(-90).max(90).optional(),
    lng: z.coerce.number().min(-180).max(180).optional(),
    createdAfter: z.string().datetime().optional(),
    createdBefore: z.string().datetime().optional(),
  })
  .refine(
    (data) => {
      // radius_km requires both lat and lng to function
      if (data.radius_km !== undefined) {
        return data.lat !== undefined && data.lng !== undefined;
      }
      return true;
    },
    { message: "radius_km requires both lat and lng coordinates" },
  );

export type SearchParamsInput = z.infer<typeof searchParamsSchema>;