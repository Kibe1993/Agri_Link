import { z } from "zod";

export const activityLabelSchema = z.enum([
  "farmer_livestock_keeper",
  "produce_trader",
  "input_supplier",
  "equipment_dealer",
  "service_provider",
  "cooperative_sacco",
  "agricultural_institution",
  "other",
]);

export const postingActivitySchema = z.enum([
  "sell_produce",
  "sell_livestock",
  "advertise_inputs",
  "advertise_equipment",
  "offer_service",
  "publish_institutional_offering",
  "start_discussion",
  "other",
]);

export const marketplaceActivitySchema = z.enum([
  "sell_produce",
  "sell_livestock",
  "sell_inputs",
  "offer_services",
  "sell_equipment",
  "buy_produce",
  "other",
]);

export const participationModeSchema = z.enum(["individual", "business"]);

/**
 * Username validation: lowercase alphanumeric with hyphens.
 * Rejects leading/trailing hyphens and consecutive hyphens to prevent
 * confusing URLs like /profile/-- or /profile/-kenya-.
 */
export const usernameFieldSchema = z
  .string()
  .min(3, "Username must be at least 3 characters")
  .max(50, "Username is too long")
  .regex(/^[a-z0-9-]+$/, "Username must be lowercase alphanumeric with hyphens")
  .refine((v) => !v.startsWith("-"), "Username cannot start with a hyphen")
  .refine((v) => !v.endsWith("-"), "Username cannot end with a hyphen")
  .refine((v) => !v.includes("--"), "Username cannot contain consecutive hyphens");

export const simplifiedOnboardingSchema = z.object({
  first_name: z.string().min(1, "First name is required").max(100, "First name is too long"),
  last_name: z.string().min(1, "Last name is required").max(100, "Last name is too long"),
  display_name: z.string().max(200).optional().nullable(),
  profile_image_url: z.string().url("Invalid URL").optional().nullable(),
  phone_number: z.string().min(10, "Valid phone number is required").max(20),
  county_id: z.string().uuid("Valid county required"),
  geo_entity_id: z.string().uuid().optional().nullable(),
  locality: z.string().max(200).optional().nullable(),
  agricultural_operating_location: z.string().max(200).optional().nullable(),
  profile_description: z.string().max(2000, "Description is too long").optional().nullable(),
  whatsapp_number: z.string().max(20).optional().nullable(),
  alternative_contact_number: z.string().max(20).optional().nullable(),
  preferred_language: z.string().max(10).optional().nullable(),
});

export type SimplifiedOnboardingInput = z.infer<typeof simplifiedOnboardingSchema>;

export const listingContextOnboardingSchema = z.object({
  activities: z.array(marketplaceActivitySchema).min(1, "Select at least one activity").max(7),
  participation_mode: participationModeSchema,
});

export type ListingContextOnboardingInput = z.infer<typeof listingContextOnboardingSchema>;

export const profileSettingsSchema = z.object({
  full_name: z.string().min(1).max(200).optional(),
  username: usernameFieldSchema.optional(),
  profile_description: z.string().max(2000).optional().nullable(),
  profile_image_url: z.string().url().optional().nullable(),
  phone_number: z.string().max(20).optional().nullable(),
  email: z.string().email().optional().nullable(),
  county_id: z.string().uuid().optional().nullable(),
  locality: z.string().max(200).optional().nullable(),
  activities: z.array(activityLabelSchema).max(8).optional(),
  account_preferences: z.record(z.string(), z.unknown()).optional(),
});

export type ProfileSettingsInput = z.infer<typeof profileSettingsSchema>;

export const createBracketSchema = z.object({
  name: z.enum(["farmer_producer", "supplier_dealer", "service_provider", "institution_financial"]),
  display_name: z.string().min(1).max(100),
  description: z.string().max(500).optional().nullable(),
});

export type CreateBracketInput = z.infer<typeof createBracketSchema>;

export const setBracketTokenRateSchema = z.object({
  bracket_id: z.string().uuid(),
  activity: postingActivitySchema,
  token_rate: z.number().min(0, "Token rate must be non-negative").max(100000, "Token rate too high"),
  currency: z.string().max(10).default("KES"),
});

export type SetBracketTokenRateInput = z.infer<typeof setBracketTokenRateSchema>;

export const createCategoryMappingSchema = z.object({
  category_id: z.string().uuid(),
  bracket_id: z.string().uuid(),
  activity: postingActivitySchema,
});

export type CreateCategoryMappingInput = z.infer<typeof createCategoryMappingSchema>;