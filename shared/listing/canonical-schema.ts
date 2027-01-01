/**
 * Canonical Zod schema for listing create/update.
 *
 * Single source of truth — supersedes both `src/schemas/listing.schema.ts`
 * (`createDraftSchema`) and `src/schemas/create-post.schema.ts`
 * (`createPostSchema`) on web, and `mobile/src/schemas/listing.schema.ts`
 * and `mobile/src/schemas/create-listing.schema.ts` on mobile.
 *
 * Divergences resolved here vs the old schemas:
 * - D2: `activity` is a first-class required field (not `posting_activity`).
 * - D3: `price_type` is explicit (supports "quote").
 * - D4: `price` empty → `null`, never `0` (enforced by builder + refine).
 * - D7: `locality` is `.uuid().nullable()`, not `.max(200)`.
 * - D11/D16: `superRefine` treats `""` as absent for `category_id`.
 * - Quote-activity gate: `quote` ⇒ `activity ∈ {offer_service, publish_institutional_offering}`.
 * - No `posting_activity`, `status`, `media_uris`, `id`, `slug`, `created_at`,
 *   `seller_profile_id` in the create shape (spec §6.2 prohibited fields).
 *
 * @listing-shared/canonical-schema
 */
import { z } from "zod";

export const postingActivitySchema = z.enum([
  "sell_produce",
  "sell_livestock",
  "advertise_inputs",
  "advertise_equipment",
  "offer_service",
  "publish_institutional_offering",

  "other",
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

/**
 * Accepts a UUID, null, undefined, or empty string (treated as null).
 * Fixes D11/D16: web wizard sends `""` for empty category_id, which fails
 * `.uuid()` validation. This preprocess normalizes `""` → `null` first.
 */
const optionalUuid = z.preprocess(
  (v) => (v === "" ? null : v),
  z.string().uuid().optional().nullable(),
);

/**
 * Accepts a trimmed string (min 1, max `max`), null, undefined, or empty
 * string (treated as null). Fixes D16: empty custom_category should be
 * absent, not a validation error.
 */
const optionalTrimmedString = (max: number) =>
  z.preprocess(
    (v) => (v === "" ? null : v),
    z.string().trim().min(1).max(max).optional().nullable(),
  );

/**
 * Accepts a string (max `max`), null, undefined, or empty string (treated
 * as null). Fixes D8/D9/D10: empty description/units should be null, not "".
 */
const optionalString = (max: number) =>
  z.preprocess(
    (v) => (v === "" ? null : v),
    z.string().max(max).optional().nullable(),
  );

/**
 * Canonical create-listing schema.
 *
 * `activity` is required here. T2.3 temporarily loosens it to optional-with-
 * default for the transition release; T5.2 re-tightens it to required.
 */
export const createListingSchema = z
  .object({
    // activity is required — both clients send it (web since T3.2, mobile since T4.6).
    activity: postingActivitySchema,
    title: z
      .string()
      .min(3, "Title must be at least 3 characters")
      .max(200, "Title must be 200 characters or less"),
    category_id: optionalUuid,
    custom_category: optionalTrimmedString(100),
    description: optionalString(5000),
    price: z
      .number()
      .min(0, "Price cannot be negative")
      .max(10_000_000, "Price exceeds maximum")
      .optional()
      .nullable(),
    price_type: z.enum(["fixed", "quote"]).default("fixed"),
    price_unit: optionalString(50),
    quantity_available: z.number().nonnegative().optional().nullable(),
    quantity_unit: optionalString(50),
    condition: listingConditionSchema.default("not_applicable"),
    location_id: optionalUuid,
    locality: optionalUuid,
    images: z.array(z.string().url()).max(10).optional(),
    attributes: z.record(z.string(), z.unknown()).default({}),
    contact_preferences: contactPreferencesSchema.optional(),
  })
  .superRefine((data, ctx) => {
    // (1) price/quote gate: fixed ⇒ positive price
    if (
      data.price_type === "fixed" &&
      (data.price === null || data.price === undefined || data.price <= 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["price"],
        message: "Price must be a positive number when price type is fixed",
      });
    }

    // (2) quote-activity gate: quote ⇒ services or institutional offering
    if (
      data.price_type === "quote" &&
      data.activity !== "offer_service" &&
      data.activity !== "publish_institutional_offering"
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["price_type"],
        message: "Request Quote is only available for services and institutional offerings",
      });
    }

    // (3) category mutual-exclusivity with ""-as-null (D16)
    const hasCategoryId =
      data.category_id !== null && data.category_id !== undefined && data.category_id !== "";
    const hasCustomCategory =
      data.custom_category !== null &&
      data.custom_category !== undefined &&
      data.custom_category !== "";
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

export type CreateListingInput = z.infer<typeof createListingSchema>;

/**
 * Canonical update-listing schema — a partial of the create schema for
 * draft PATCH. `activity` is omitted (not editable post-create).
 */
export const updateListingSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  description: optionalString(5000),
  price: z.number().min(0).max(10_000_000).optional().nullable(),
  price_type: z.enum(["fixed", "quote"]).optional(),
  price_unit: optionalString(50),
  quantity_available: z.number().nonnegative().optional().nullable(),
  quantity_unit: optionalString(50),
  condition: listingConditionSchema.optional(),
  category_id: optionalUuid,
  custom_category: optionalTrimmedString(100),
  location_id: optionalUuid,
  locality: optionalUuid,
  attributes: z.record(z.string(), z.unknown()).optional(),
  contact_preferences: contactPreferencesSchema.optional(),
  status: z.literal("draft").optional(),
});

export type UpdateListingInput = z.infer<typeof updateListingSchema>;