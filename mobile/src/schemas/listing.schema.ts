import { z } from "zod";

// Canonical schemas re-exported from the shared listing module (parity fix D12).
// The canonical schema is the single source of truth for validation — both
// clients validate against the same Zod schema.
export {
  listingConditionSchema,
  contactPreferencesSchema,
  createListingSchema as createDraftSchema,
  updateListingSchema,
} from "@listing-shared/index";
export type { UpdateListingInput } from "@listing-shared/index";

/**
 * Input type for `createDraft` / `createPost`.
 *
 * Kept as an explicit backward-compatible type (not `z.infer` of the canonical
 * schema, which would require `activity` in the output). T4.2/T4.6 converge
 * this to `CreateListingInput` from `@listing-shared` when the wizard and
 * service are updated to pass `activity`, `locality`, and `type_specific`.
 */
export type CreateDraftInput = {
  category_id?: string | null;
  custom_category?: string | null;
  title: string;
  description?: string | null;
  price?: number | null;
  price_type?: "fixed" | "quote";
  price_unit?: string | null;
  quantity_available?: number | null;
  quantity_unit?: string | null;
  condition?: "new" | "used" | "refurbished" | "not_applicable";
  location_id?: string | null;
  attributes?: Record<string, unknown>;
  contact_preferences?: { telephone: boolean; whatsapp: boolean };
};

// --- Mobile-specific schemas (not part of listing parity) ---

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