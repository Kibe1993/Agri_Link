import { z } from "zod";

export const listingConditionEnum = z.enum([
  "new",
  "used",
  "refurbished",
  "not_applicable",
]);

export const wizardFormSchema = z.object({
  category_id: z.string().uuid("Valid category is required"),
  title: z.string().min(3, "Title must be at least 3 characters").max(200, "Title must be 200 characters or less"),
  description: z.string().max(5000, "Description must be 5000 characters or less").optional().nullable(),
  price: z.number().positive("Price must be positive").max(10_000_000, "Price exceeds maximum"),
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
});

export type WizardFormValues = z.infer<typeof wizardFormSchema>;

export const CONDITION_OPTIONS: { value: z.infer<typeof listingConditionEnum>; label: string }[] = [
  { value: "new", label: "New" },
  { value: "used", label: "Used" },
  { value: "refurbished", label: "Refurbished" },
  { value: "not_applicable", label: "N/A" },
];