import { z } from "zod";

export const servicePricingModelSchema = z.enum([
  "fixed_price",
  "starting_price",
  "hourly_rate",
  "per_acre_rate",
  "per_animal_rate",
  "consultation_fee",
  "quote_required",
]);

export const offeringStatusSchema = z.enum([
  "draft",
  "awaiting_payment",
  "pending_review",
  "active",
  "rejected",
  "paused",
  "suspended",
  "archived",
]);

export const contactPreferencesSchema = z.object({
  telephone: z.boolean().default(true),
  whatsapp: z.boolean().default(true),
});

export const createServiceOfferingSchema = z
  .object({
    title: z
      .string()
      .min(3, "Title must be at least 3 characters")
      .max(200, "Title must be 200 characters or less"),
    category_id: z.string().uuid("Valid category is required"),
    description: z
      .string()
      .max(5000, "Description must be 5000 characters or less")
      .optional()
      .nullable(),
    pricing_model: servicePricingModelSchema,
    price: z
      .number()
      .nonnegative("Price must be non-negative")
      .max(10_000_000, "Price exceeds maximum")
      .nullable()
      .optional(),
    price_unit: z.string().max(50).optional().nullable(),
    coverage_areas: z.array(z.string()).default([]),
    availability: z.record(z.string(), z.unknown()).default({}),
    attributes: z.record(z.string(), z.unknown()).default({}),
    location_id: z.string().uuid().optional().nullable(),
    organisation_id: z.string().uuid().optional().nullable(),
    contact_preferences: contactPreferencesSchema.optional(),
    expires_at: z.string().datetime().optional().nullable(),
  })
  .refine(
    (data) =>
      data.pricing_model === "quote_required" ||
      (data.price !== null && data.price !== undefined),
    {
      message: "Price is required when pricing model is not quote_required",
      path: ["price"],
    },
  );

export type CreateServiceOfferingInput = z.infer<typeof createServiceOfferingSchema>;

export const updateServiceOfferingSchema = z
  .object({
    title: z.string().min(3).max(200).optional(),
    category_id: z.string().uuid().optional(),
    description: z.string().max(5000).optional().nullable(),
    pricing_model: servicePricingModelSchema.optional(),
    price: z
      .number()
      .nonnegative()
      .max(10_000_000)
      .nullable()
      .optional(),
    price_unit: z.string().max(50).optional().nullable(),
    coverage_areas: z.array(z.string()).optional(),
    availability: z.record(z.string(), z.unknown()).optional(),
    attributes: z.record(z.string(), z.unknown()).optional(),
    location_id: z.string().uuid().optional().nullable(),
    organisation_id: z.string().uuid().optional().nullable(),
    contact_preferences: contactPreferencesSchema.optional(),
    expires_at: z.string().datetime().optional().nullable(),
  })
  .refine(
    (data) => {
      if (
        data.pricing_model !== undefined &&
        data.pricing_model !== "quote_required"
      ) {
        return data.price !== null && data.price !== undefined;
      }
      return true;
    },
    {
      message: "Price is required when pricing model is not quote_required",
      path: ["price"],
    },
  );

export type UpdateServiceOfferingInput = z.infer<typeof updateServiceOfferingSchema>;

export const listServiceOfferingsQuerySchema = z.object({
  category_id: z.string().uuid().optional(),
  pricing_model: servicePricingModelSchema.optional(),
  status: offeringStatusSchema.optional(),
  organisation_id: z.string().uuid().optional(),
  provider_profile_id: z.string().uuid().optional(),
  location_id: z.string().uuid().optional(),
  search: z.string().max(200).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type ListServiceOfferingsQuery = z.infer<typeof listServiceOfferingsQuerySchema>;