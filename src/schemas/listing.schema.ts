/**
 * Listing schema shims — re-exports the canonical schemas from @listing-shared.
 *
 * Local definitions for createDraftSchema, updateListingSchema,
 * listingConditionSchema, and contactPreferencesSchema have been removed
 * (T3.1). The canonical source is `shared/listing/canonical-schema.ts`.
 *
 * Web-specific utilities that are NOT part of the create/update parity
 * concern (listingStatusSchema, moderationStatusSchema, getAllowedEditFields,
 * validateAttributesAgainstCategory, fileMetadataSchema) remain here.
 */
import { z } from "zod";
import type { CategoryAttribute } from "@/types/category.types";

// ── Canonical schemas (re-exported from shared module) ──
export {
  createListingSchema as createDraftSchema,
  updateListingSchema,
  listingConditionSchema,
  contactPreferencesSchema,
} from "@listing-shared/index";
export type {
  CreateListingInput as CreateDraftInput,
  UpdateListingInput,
} from "@listing-shared/index";

// ── Web-specific schemas (not part of create/update parity) ──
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

const FULL_EDIT_FIELDS = new Set([
  "title",
  "description",
  "price",
  "price_type",
  "price_unit",
  "quantity_available",
  "quantity_unit",
  "condition",
  "category_id",
  "custom_category",
  "location_id",
  "attributes",
  "contact_preferences",
]);

const LIMITED_EDIT_FIELDS = new Set([
  "description",
  "price",
  "price_type",
  "quantity_available",
  "quantity_unit",
  "contact_preferences",
]);

const FULL_EDIT_STATUSES = new Set(["draft", "corrections_requested"]);
const LIMITED_EDIT_STATUSES = new Set(["active", "paused"]);

export function getAllowedEditFields(status: string): Set<string> | null {
  if (FULL_EDIT_STATUSES.has(status)) return FULL_EDIT_FIELDS;
  if (LIMITED_EDIT_STATUSES.has(status)) return LIMITED_EDIT_FIELDS;
  return null;
}

export function validateAttributesAgainstCategory(
  attributes: Record<string, unknown>,
  categoryAttributes: CategoryAttribute[],
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Attributes are optional — `is_required` is NOT enforced. The "produce"
  // category covers all farm produce (livestock, poultry, silage, grains,
  // fruits, etc.) and a single fixed set of required attributes cannot apply
  // to every listing type. Only validate the type/format of values that are
  // actually provided; absent attributes are always allowed.
  for (const attr of categoryAttributes) {
    const value = attributes[attr.attribute_key];

    if (value === undefined || value === null || value === "") continue;

    switch (attr.data_type) {
      case "text":
        if (typeof value !== "string") {
          errors.push(`${attr.attribute_name} must be text`);
        }
        break;
      case "number":
        if (typeof value !== "number" || Number.isNaN(value)) {
          errors.push(`${attr.attribute_name} must be a number`);
        }
        break;
      case "boolean":
        if (typeof value !== "boolean") {
          errors.push(`${attr.attribute_name} must be true or false`);
        }
        break;
      case "select":
        if (typeof value !== "string" || !attr.options?.includes(value)) {
          errors.push(`${attr.attribute_name} must be one of: ${attr.options?.join(", ") ?? ""}`);
        }
        break;
    }
  }

  // Unknown attributes are silently ignored (not rejected). Both web and mobile
  // may send extra keys (e.g. `type_specific` from the payload builder, or
  // free-form attributes from CategoryTailoredFields). The server only
  // validates attributes that the category actually defines.
  // — "Category Attributes Are Optional and Hidden"

  return { valid: errors.length === 0, errors };
}

export const fileMetadataSchema = z.object({
  filename: z.string().min(1),
  content_type: z.enum(["image/jpeg", "image/png", "image/webp"]),
  size: z.number().positive().max(5 * 1024 * 1024, "File must be 5MB or less"),
});

export type FileMetadataInput = z.infer<typeof fileMetadataSchema>;