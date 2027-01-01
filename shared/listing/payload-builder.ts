/**
 * Canonical payload builder — coerces `CanonicalFormState` to the wire
 * `CreateListingInput`.
 *
 * This is the SINGLE place that encodes null-vs-empty, default, and
 * `type_specific` nesting rules. Both wizards call this; neither
 * constructs the wire payload inline.
 *
 * Divergences fixed by construction:
 * - D4: empty price → `null`, never `0`.
 * - D5: `custom_category` trimmed or `null`.
 * - D6: `type_specific` nested under `attributes.type_specific`.
 * - D7/D14: `locality` emitted as a separate top-level key.
 * - D8: empty description → `null`, never `""`.
 * - D9/D10: empty units → `null`, never `"kg"`.
 * - D11: empty `category_id` → `null`, never `""`.
 * - D2: `activity` derived from `LISTING_TYPE_ACTIVITY_MAP`.
 *
 * Pure function, no network calls.
 *
 * @listing-shared/payload-builder
 */
import type { CanonicalFormState, ListingType, PostingActivity } from "./form-types";
import type { CreateListingInput } from "./canonical-schema";
import { LISTING_TYPE_ACTIVITY_MAP } from "./activity-map";

/** Treats empty string as null (fixes D8/D9/D10/D11). */
function normalizeOptionalString(value: string | null): string | null {
  if (value === null || value.trim() === "") return null;
  return value.trim();
}

export function buildCanonicalPayload(
  formState: CanonicalFormState,
  listingType: ListingType,
  activityOverride?: PostingActivity,
): CreateListingInput {
  const isQuote = formState.price_type === "quote";

  return {
    activity: activityOverride ?? LISTING_TYPE_ACTIVITY_MAP[listingType],
    title: formState.title,
    category_id: normalizeOptionalString(formState.category_id),
    custom_category: normalizeOptionalString(formState.custom_category),
    description: normalizeOptionalString(formState.description),
    // D4: quote ⇒ null; empty ⇒ null; never 0
    price: isQuote ? null : (formState.price ?? null),
    price_type: formState.price_type,
    price_unit: normalizeOptionalString(formState.price_unit),
    quantity_available: formState.quantity_available ?? null,
    quantity_unit: normalizeOptionalString(formState.quantity_unit),
    condition: formState.condition,
    location_id: normalizeOptionalString(formState.location_id),
    locality: normalizeOptionalString(formState.locality),
    images: formState.images,
    // D6: type_specific nested under attributes
    attributes: {
      ...formState.attributes,
      type_specific: { ...formState.type_specific },
    },
    contact_preferences: { ...formState.contact_preferences },
  };
}