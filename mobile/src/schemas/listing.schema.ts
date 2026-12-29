import { z } from "zod";

export const listingStatusSchema = z.enum([
  "draft",
  "awaiting_payment",
  "payment_processing",
  "pending_review",
  "corrections_requested",
  "active",
  "rejected",
  "sold",
  "expired",
  "paused",
  "suspended",
]);

export const moderationStatusSchema = z.enum([
  "pending_review",
  "approved",
  "rejected",
  "corrections_requested",
]);

export const listingConditionSchema = z.enum([
  "new",
  "used",
  "refurbished",
  "not_applicable",
]);

export const contactPreferencesSchema = z.object({
  telephone: z.boolean().default(true),
  whatsapp: z.boolean().default(true),
});

export const createDraftSchema = z.object({
  category_id: z.string().uuid("Valid category is required"),
  title: z.string().min(3, "Title must be at least 3 characters").max(200, "Title must be 200 characters or less"),
  description: z.string().max(5000, "Description must be 5000 characters or less").optional().nullable(),
  price: z.number().positive("Price must be positive").max(10_000_000, "Price exceeds maximum"),
  price_unit: z.string().max(50).optional().nullable(),
  quantity_available: z.number().nonnegative().optional().nullable(),
  quantity_unit: z.string().max(50).optional().nullable(),
  condition: listingConditionSchema.default("not_applicable"),
  location_id: z.string().uuid().optional().nullable(),
  attributes: z.record(z.string(), z.unknown()).default({}),
  contact_preferences: contactPreferencesSchema.optional(),
});

export type CreateDraftInput = z.infer<typeof createDraftSchema>;

export const updateListingSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  description: z.string().max(5000).optional().nullable(),
  price: z.number().positive().max(10_000_000).optional(),
  price_unit: z.string().max(50).optional().nullable(),
  quantity_available: z.number().nonnegative().optional().nullable(),
  quantity_unit: z.string().max(50).optional().nullable(),
  condition: listingConditionSchema.optional(),
  category_id: z.string().uuid().optional(),
  location_id: z.string().uuid().optional().nullable(),
  attributes: z.record(z.string(), z.unknown()).optional(),
  contact_preferences: contactPreferencesSchema.optional(),
  status: z.literal("draft").optional(),
});

export type UpdateListingInput = z.infer<typeof updateListingSchema>;

export const fileMetadataSchema = z.object({
  filename: z.string().min(1),
  content_type: z.enum(["image/jpeg", "image/png", "image/webp"]),
  size: z.number().positive().max(5 * 1024 * 1024, "File must be 5MB or less"),
});

export type FileMetadataInput = z.infer<typeof fileMetadataSchema>;
/**
 * Optional filter params for the authenticated user's own listings
 * (`GET /api/profile/me/listings`). Both fields are optional — when absent,
 * no filter is applied and the backend returns all of the user's own
 * non-deleted listings (spec §1.2.3, §6.2.4).
 *
 * Decoupled from `searchParamsSchema` to avoid search regression and to
 * enable My Listings-specific enum validation.
 */
export const publicationStateSchema = z.enum([
  "draft",
  "unpublished",
  "published",
  "paused",
  "expired",
]);

export const paymentStateSchema = z.enum([
  "unpaid",
  "pending",
  "paid",
  "failed",
  "refunded",
  "reversed",
]);

export const myListingsParamsSchema = z.object({
  publication_state: publicationStateSchema.optional(),
  payment_state: paymentStateSchema.optional(),
});

export type MyListingsParams = z.infer<typeof myListingsParamsSchema>;