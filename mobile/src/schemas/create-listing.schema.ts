// Re-export the canonical schema for form validation (parity fix D12).
// The canonical schema is the single source of truth — both clients use
// the same Zod schema for wizard form validation.
export {
  createListingSchema as wizardFormSchema,
  listingConditionSchema as listingConditionEnum,
} from "@listing-shared/index";
export type { CreateListingInput } from "@listing-shared/index";

/**
 * Form values type for the mobile wizard.
 *
 * Kept as an explicit backward-compatible type (not `z.infer` of the canonical
 * schema, which would require `activity` and other canonical fields in the
 * output). T4.2 will converge this to include all canonical fields
 * (`activity`, `locality`, `type_specific`) when the wizard is restructured.
 *
 * `media_uris` is a form-only extension — collected locally for upload but
 * stripped before the wire payload is built (D13). Not in the canonical schema.
 */
export type WizardFormValues = {
  category_id: string | null;
  custom_category: string | null;
  title: string;
  description: string | null;
  price: number | null;
  price_type: "fixed" | "quote";
  price_unit: string | null;
  quantity_available: number | null;
  quantity_unit: string | null;
  condition: "new" | "used" | "refurbished" | "not_applicable";
  location_id: string | null;
  locality: string | null;
  attributes: Record<string, unknown>;
  type_specific: Record<string, string>;
  contact_preferences?: { telephone: boolean; whatsapp: boolean };
  media_uris: string[];
};

export const CONDITION_OPTIONS: { value: "new" | "used" | "refurbished" | "not_applicable"; label: string }[] = [
  { value: "new", label: "New" },
  { value: "used", label: "Used" },
  { value: "refurbished", label: "Refurbished" },
  { value: "not_applicable", label: "N/A" },
];