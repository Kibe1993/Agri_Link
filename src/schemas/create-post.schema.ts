import { z } from "zod";
import { postingActivitySchema } from "@/schemas/unified-profile.schema";
import { listingConditionSchema, contactPreferencesSchema } from "@/schemas/listing.schema";

export const createPostSchema = z.object({
  activity: postingActivitySchema,
  title: z.string().min(3, "Title must be at least 3 characters").max(200, "Title is too long"),
  category_id: z.string().uuid("Valid category required").optional().nullable(),
  custom_category: z.string().trim().min(1, "Custom category cannot be empty").max(100, "Custom category is too long").optional().nullable(),
  description: z.string().max(5000).optional().nullable(),
  price: z.number().min(0, "Price cannot be negative").max(10_000_000, "Price exceeds maximum").optional().nullable(),
  price_type: z.enum(["fixed", "quote"]).default("fixed"),
  price_unit: z.string().max(50).optional().nullable(),
  quantity_available: z.number().nonnegative().optional().nullable(),
  quantity_unit: z.string().max(50).optional().nullable(),
  condition: listingConditionSchema.default("not_applicable"),
  location_id: z.string().uuid().optional().nullable(),
  locality: z.string().max(200).optional().nullable(),
  images: z.array(z.string().url()).max(10).optional(),
  attributes: z.record(z.string(), z.unknown()).default({}),
  contact_preferences: contactPreferencesSchema.optional(),
}).superRefine((data, ctx) => {
  // price_type = 'fixed' → price must be a positive number (> 0)
  if (data.price_type === "fixed" && (data.price === null || data.price === undefined || data.price <= 0)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["price"],
      message: "Price must be a positive number when price type is fixed",
    });
  }
  // price_type = 'quote' → price is ignored (coerced to null in the route)
  // price_type = 'quote' → activity must be offer_service or publish_institutional_offering
  if (data.price_type === "quote" && data.activity !== "offer_service" && data.activity !== "publish_institutional_offering") {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["price_type"],
      message: "Request Quote is only available for services and institutional offerings",
    });
  }
  // Exactly one of category_id / custom_category must be present
  const hasCategoryId = data.category_id !== null && data.category_id !== undefined;
  const hasCustomCategory = data.custom_category !== null && data.custom_category !== undefined && data.custom_category !== "";
  if (hasCategoryId && hasCustomCategory) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["custom_category"],
      message: "Provide either a predefined category or a custom category, not both",
    });
  }
  if (!hasCategoryId && !hasCustomCategory) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["category_id"],
      message: "Select a category or type a custom one",
    });
  }
});

export type CreatePostInput = z.infer<typeof createPostSchema>;