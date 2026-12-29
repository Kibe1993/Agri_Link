import { z } from "zod";

export const listingConditionEnum = z.enum([
  "new",
  "used",
  "refurbished",
  "not_applicable",
]);

export const wizardFormSchema = z.object({
  category_id: z.string().uuid("Valid category is required").optional().nullable(),
  custom_category: z.string().trim().min(1).max(100).optional().nullable(),
  title: z.string().min(3, "Title must be at least 3 characters").max(200, "Title must be 200 characters or less"),
  description: z.string().max(5000, "Description must be 5000 characters or less").optional().nullable(),
  price: z.number().min(0, "Price cannot be negative").max(10_000_000, "Price exceeds maximum").optional().nullable(),
  price_type: z.enum(["fixed", "quote"]).default("fixed"),
  price_unit: z.string().max(50).optional().nullable(),
  quantity_available: z.number().nonnegative().optional().nullable(),
  quantity_unit: z.string().max(50).optional().nullable(),
  condition: listingConditionEnum.default("not_applicable"),
  location_id: z.string().uuid().optional().nullable(),
  attributes: z.record(z.string(), z.unknown()).default({}),
  contact_preferences: z
    .object({
      telephone: z.boolean().default(true),
      whatsapp: z.boolean().default(true),
    })
    .optional(),
  media_uris: z.array(z.string()).default([]),
}).superRefine((data, ctx) => {
  if (data.price_type === "fixed" && (data.price === null || data.price === undefined || data.price <= 0)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["price"], message: "Price must be a positive number when price type is fixed" });
  }
  // price_type = 'quote' → price is ignored (coerced to null by the API)
  const hasCategoryId = data.category_id !== null && data.category_id !== undefined && data.category_id !== "";
  const hasCustomCategory = data.custom_category !== null && data.custom_category !== undefined && data.custom_category !== "";
  if (hasCategoryId && hasCustomCategory) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["custom_category"], message: "Provide either a predefined category or a custom category, not both" });
  }
  if (!hasCategoryId && !hasCustomCategory) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["category_id"], message: "Select a category or type a custom one" });
  }
});

export type WizardFormValues = z.infer<typeof wizardFormSchema>;

export const CONDITION_OPTIONS: { value: z.infer<typeof listingConditionEnum>; label: string }[] = [
  { value: "new", label: "New" },
  { value: "used", label: "Used" },
  { value: "refurbished", label: "Refurbished" },
  { value: "not_applicable", label: "N/A" },
];