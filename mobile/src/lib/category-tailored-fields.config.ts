import type { ListingType } from "@/types/category.types";

/**
 * Type-specific field configuration and quote-allowed types are re-exported
 * from the shared listing module — single source of truth (parity fix D15).
 * T4.3 renders these fields in the mobile Details step.
 */
export {
  TYPE_SPECIFIC_FIELDS as CATEGORY_TYPE_FIELDS,
  QUOTE_ALLOWED_TYPES,
} from "@listing-shared/index";
export type { TypeSpecificFieldDef as TailoredFieldConfig } from "@listing-shared/index";

/**
 * Per-listing-type price unit presets for the mobile UnitPicker.
 * Mobile-specific UI concern — not part of the wire payload or schema parity.
 */
export const CATEGORY_TYPE_PRICE_UNITS: Record<ListingType, string[]> = {
  produce: ["kg", "bag", "crate", "litre", "piece", "dozen", "tonne", "bunch"],
  products: ["piece", "bag", "kg", "litre", "tonne"],
  services: ["per_hour", "per_day", "per_acre", "per_job", "fixed"],
  finance: ["fixed"],
};