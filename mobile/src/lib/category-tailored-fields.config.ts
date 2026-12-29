import type { ListingType } from "@/types/category.types";

/**
 * Per-listing-type tailored field configuration for the mobile create flow.
 * Mirrors the web `CATEGORY_TYPE_FIELDS` / `CATEGORY_TYPE_PRICE_UNITS` from
 * `src/components/category-tailored-fields.tsx`.
 *
 * Fields are optional and hidden by default — only shown when the user
 * selects a category of the corresponding type.
 */

export type TailoredFieldConfig = {
  key: string;
  label: string;
  type: "text" | "select";
  hint?: string;
  options?: string[];
};

export const CATEGORY_TYPE_FIELDS: Record<ListingType, TailoredFieldConfig[]> = {
  produce: [
    { key: "variety", label: "Variety", type: "text", hint: "e.g. Roma, Beefsteak" },
    { key: "grade", label: "Grade", type: "text", hint: "e.g. Grade A, Grade B" },
    { key: "harvest_date", label: "Harvest date", type: "text", hint: "e.g. 2024-01-15" },
    { key: "organic_certification", label: "Organic certification", type: "select", options: ["None", "Organic", "In conversion", "Certified organic"] },
  ],
  products: [
    { key: "brand", label: "Brand", type: "text" },
    { key: "model", label: "Model", type: "text" },
    { key: "warranty", label: "Warranty", type: "text", hint: "e.g. 12 months" },
  ],
  services: [
    { key: "pricing_model", label: "Pricing model", type: "select", options: ["Fixed", "Hourly", "Per day", "Per project", "Negotiable"] },
    { key: "service_area", label: "Service area", type: "text", hint: "Counties or regions you serve" },
    { key: "availability_schedule", label: "Availability", type: "text", hint: "e.g. Mon-Fri 8am-5pm" },
  ],
  finance: [
    { key: "offering_type", label: "Offering type", type: "select", options: ["Loan", "Savings", "Insurance", "Grant", "Credit"] },
    { key: "amount_range", label: "Amount range (KES)", type: "text", hint: "e.g. 10,000 - 500,000" },
    { key: "interest_rate", label: "Interest rate", type: "text", hint: "e.g. 12% p.a." },
    { key: "application_method", label: "Application method", type: "select", options: ["Online", "In-person", "Phone", "Mixed"] },
  ],
};

export const CATEGORY_TYPE_PRICE_UNITS: Record<ListingType, string[]> = {
  produce: ["kg", "bag", "crate", "litre", "piece", "dozen", "tonne", "bunch"],
  products: ["piece", "bag", "kg", "litre", "tonne"],
  services: ["per_hour", "per_day", "per_acre", "per_job", "fixed"],
  finance: ["fixed"],
};

/**
 * Listing types that allow "Request Quote" as a price option.
 * Maps to web `allowsQuote` on `ActivityWorkflow`.
 */
export const QUOTE_ALLOWED_TYPES: ListingType[] = ["services", "finance"];