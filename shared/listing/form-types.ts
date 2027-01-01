/**
 * Shared form-state types for the listing create wizard.
 *
 * Single source of truth — imported by both the web wizard
 * (`src/components/listing-wizard/`) and the mobile wizard
 * (`mobile/src/app/create/`). No platform-specific types here.
 *
 * @listing-shared/form-types
 */

/** The four canonical listing types the wizard models. */
export type ListingType = "produce" | "products" | "services" | "finance";

/** The seven posting activities the backend accepts (start_discussion removed — discussions are not listings). */
export type PostingActivity =
  | "sell_produce"
  | "sell_livestock"
  | "advertise_inputs"
  | "advertise_equipment"
  | "offer_service"
  | "publish_institutional_offering"
  | "other";

export type PriceType = "fixed" | "quote";

export type ListingCondition = "new" | "used" | "refurbished" | "not_applicable";

export type StepId = "category" | "details" | "pricing" | "location" | "media" | "review";

export interface ContactPreferences {
  telephone: boolean;
  whatsapp: boolean;
}

/**
 * Type-specific attribute values, nested under `attributes.type_specific`
 * in the wire payload (fixes D6). All values are strings or null — the
 * builder coerces empty to null.
 */
export interface TypeSpecificValues {
  harvest_date?: string | null;
  organic_certification?: string | null;
  brand?: string | null;
  model?: string | null;
  warranty?: string | null;
  pricing_model?: string | null;
  service_area?: string | null;
  availability_schedule?: string | null;
  offering_type?: string | null;
  amount_range?: string | null;
  interest_rate?: string | null;
  application_method?: string | null;
  [key: string]: string | null | undefined;
}

/**
 * The canonical form state shared by both wizards. This is the raw,
 * pre-builder shape — `buildCanonicalPayload` coerces it to the wire
 * `CreateListingInput`.
 *
 * Key parity fixes encoded here:
 * - `locality` is a SEPARATE field from `location_id` (D7/D14).
 * - `price` is `number | null` — never `0` for empty (D4).
 * - `description` is `string | null` — never `""` for empty (D8).
 * - `price_unit`/`quantity_unit` are `string | null` — never `"kg"` default (D9/D10).
 * - `category_id` is `string | null` — never `""` (D11).
 * - `type_specific` is a sub-object, nested by the builder (D6).
 */
export interface CanonicalFormState {
  category_id: string | null;
  custom_category: string | null;
  title: string;
  description: string | null;
  price: number | null;
  price_type: PriceType;
  price_unit: string | null;
  quantity_available: number | null;
  quantity_unit: string | null;
  condition: ListingCondition;
  location_id: string | null;
  locality: string | null;
  attributes: Record<string, unknown>;
  type_specific: TypeSpecificValues;
  contact_preferences: ContactPreferences;
  images: string[];
}