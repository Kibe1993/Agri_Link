import { z } from "zod";

export const sortOptionSchema = z.enum(["recent", "price_low", "price_high", "relevant", "featured"]).default("recent");

export const searchParamsSchema = z.object({
  q: z.string().max(200).optional(),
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
});

export type SearchParamsInput = z.infer<typeof searchParamsSchema>;