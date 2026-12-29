import { z } from "zod";
import type { CategoryAttribute } from "@/types/category.types";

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

const FULL_EDIT_FIELDS = new Set([
  "title",
  "description",
  "price",
  "price_unit",
  "quantity_available",
  "quantity_unit",
  "condition",
  "category_id",
  "location_id",
  "attributes",
  "contact_preferences",
]);

const LIMITED_EDIT_FIELDS = new Set([
  "description",
  "price",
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

  const validKeys = new Set(categoryAttributes.map((a) => a.attribute_key));
  for (const key of Object.keys(attributes)) {
    if (!validKeys.has(key) && attributes[key] !== undefined && attributes[key] !== null) {
      errors.push(`Unknown attribute: ${key}`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export const fileMetadataSchema = z.object({
  filename: z.string().min(1),
  content_type: z.enum(["image/jpeg", "image/png", "image/webp"]),
  size: z.number().positive().max(5 * 1024 * 1024, "File must be 5MB or less"),
});

export type FileMetadataInput = z.infer<typeof fileMetadataSchema>;