/**
 * Canonical field definitions — the single source for both wizards.
 *
 * Both web and mobile render this exact field set, with these exact
 * `required`, `default`, and `inputType` values. Platform-specific
 * styling is allowed; platform-specific field presence/shape is not.
 *
 * @listing-shared/field-definitions
 */
import type { StepId, ListingType, PriceType, ListingCondition } from "./form-types";

export type InputType =
  | "text"
  | "textarea"
  | "number"
  | "select"
  | "toggle"
  | "date"
  | "image-array";

export interface SelectOption {
  value: string;
  label: string;
}

export interface CanonicalFieldDef {
  key: string;
  label: string;
  required: boolean;
  default: unknown;
  inputType: InputType;
  step: StepId;
  unit?: string;
  options?: readonly SelectOption[];
  /** If present, the field is only shown for these listing types. */
  applicableTypes?: readonly ListingType[];
  validationMessageId?: string;
}

const CONDITION_OPTIONS: readonly SelectOption[] = [
  { value: "new", label: "New" },
  { value: "used", label: "Used" },
  { value: "refurbished", label: "Refurbished" },
  { value: "not_applicable", label: "N/A" },
];

const PRICE_TYPE_OPTIONS: readonly SelectOption[] = [
  { value: "fixed", label: "Fixed Price" },
  { value: "quote", label: "Request Quote" },
];

/**
 * The canonical field set across all 6 steps. Order within a step is the
 * render order. Both wizards consume this array filtered by step.
 */
export const CANONICAL_FIELDS: readonly CanonicalFieldDef[] = [
  // ── Category step ──
  {
    key: "category_id",
    label: "Category",
    required: true,
    default: null,
    inputType: "select",
    step: "category",
    validationMessageId: "category_required",
  },
  {
    key: "custom_category",
    label: "Custom Category",
    required: false,
    default: null,
    inputType: "text",
    step: "category",
    validationMessageId: "custom_category_max",
  },
  // ── Details step ──
  {
    key: "title",
    label: "Title",
    required: true,
    default: "",
    inputType: "text",
    step: "details",
    validationMessageId: "title_length",
  },
  {
    key: "description",
    label: "Description",
    required: false,
    default: null,
    inputType: "textarea",
    step: "details",
  },
  {
    key: "condition",
    label: "Condition",
    required: false,
    default: "not_applicable" satisfies ListingCondition,
    inputType: "select",
    step: "details",
    options: CONDITION_OPTIONS,
  },
  // ── Pricing step ──
  {
    key: "price_type",
    label: "Price Type",
    required: false,
    default: "fixed" satisfies PriceType,
    inputType: "toggle",
    step: "pricing",
    applicableTypes: ["services", "finance"],
    options: PRICE_TYPE_OPTIONS,
  },
  {
    key: "price",
    label: "Price",
    required: true,
    default: null,
    inputType: "number",
    step: "pricing",
    validationMessageId: "price_positive",
  },
  {
    key: "price_unit",
    label: "Price Unit",
    required: false,
    default: null,
    inputType: "text",
    step: "pricing",
  },
  {
    key: "quantity_available",
    label: "Quantity Available",
    required: false,
    default: null,
    inputType: "number",
    step: "pricing",
  },
  {
    key: "quantity_unit",
    label: "Quantity Unit",
    required: false,
    default: null,
    inputType: "text",
    step: "pricing",
  },
  // ── Location step ──
  {
    key: "location_id",
    label: "County",
    required: false,
    default: null,
    inputType: "select",
    step: "location",
  },
  {
    key: "locality",
    label: "Locality",
    required: false,
    default: null,
    inputType: "select",
    step: "location",
  },
  // ── Media step ──
  {
    key: "images",
    label: "Images",
    required: false,
    default: [],
    inputType: "image-array",
    step: "media",
  },
  // ── Review step ── (no input fields; review-only)
  {
    key: "contact_preferences.telephone",
    label: "Allow telephone contact",
    required: false,
    default: true,
    inputType: "toggle",
    step: "review",
  },
  {
    key: "contact_preferences.whatsapp",
    label: "Allow WhatsApp contact",
    required: false,
    default: true,
    inputType: "toggle",
    step: "review",
  },
];

/** Returns the fields for a given step, optionally filtered by listing type. */
export function getFieldsForStep(
  step: StepId,
  listingType?: ListingType,
): readonly CanonicalFieldDef[] {
  return CANONICAL_FIELDS.filter(
    (f) =>
      f.step === step &&
      (f.applicableTypes === undefined || listingType === undefined || f.applicableTypes.includes(listingType)),
  );
}