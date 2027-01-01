/**
 * Type-specific field configuration per listing type.
 *
 * Per decision O2, `produce` uses web's field set (`harvest_date`,
 * `organic_certification`) — mobile's `variety`/`grade` are dropped
 * (mobile never rendered them anyway).
 *
 * Single source of truth — supersedes web `TYPE_FIELDS` and mobile
 * `CATEGORY_TYPE_FIELDS`.
 *
 * @listing-shared/type-specific-config
 */
import type { ListingType } from "./form-types";

export interface TypeSpecificFieldDef {
  key: string;
  label: string;
  inputType: "text" | "date" | "select";
  options?: readonly string[];
}

export const TYPE_SPECIFIC_FIELDS: Record<ListingType, readonly TypeSpecificFieldDef[]> = {
  produce: [
    { key: "harvest_date", label: "Harvest Date", inputType: "date" },
    {
      key: "organic_certification",
      label: "Organic Certification",
      inputType: "select",
      options: ["None", "Organic", "In conversion", "Certified organic"],
    },
  ],
  products: [
    { key: "brand", label: "Brand", inputType: "text" },
    { key: "model", label: "Model", inputType: "text" },
    { key: "warranty", label: "Warranty", inputType: "text" },
  ],
  services: [
    { key: "pricing_model", label: "Pricing Model", inputType: "text" },
    { key: "service_area", label: "Service Area", inputType: "text" },
    { key: "availability_schedule", label: "Availability Schedule", inputType: "text" },
  ],
  finance: [
    { key: "offering_type", label: "Offering Type", inputType: "text" },
    { key: "amount_range", label: "Amount Range", inputType: "text" },
    { key: "interest_rate", label: "Interest Rate", inputType: "text" },
    { key: "application_method", label: "Application Method", inputType: "text" },
  ],
};

/** Listing types that support `price_type: "quote"` (Request Quote). */
export const QUOTE_ALLOWED_TYPES: readonly ListingType[] = ["services", "finance"];