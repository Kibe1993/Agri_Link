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

export const simplifiedOnboardingSchema = z.object({
  full_name: z.string().min(1, "Name is required").max(200, "Name is too long"),
  profile_image_url: z.string().url("Valid image URL required").optional().nullable(),
  phone_number: z.string().max(20).optional().nullable(),
  locality: z.string().max(200).optional().nullable(),
  profile_description: z.string().max(2000, "Description is too long").optional().nullable(),
});

export type SimplifiedOnboardingInput = z.infer<typeof simplifiedOnboardingSchema>;

export const listingContextOnboardingSchema = z.object({
  county_id: z.string().uuid("Valid county required"),
  geo_entity_id: z.string().uuid("Valid sub-county required").optional().nullable(),
  locality: z.string().max(200).optional().nullable(),
  activities: z.array(activityLabelSchema).min(1, "Select at least one activity").max(8),
});

export type ListingContextOnboardingInput = z.infer<typeof listingContextOnboardingSchema>;

export const profileSettingsSchema = z.object({
  full_name: z.string().min(1).max(200).optional(),
  username: z.string().min(3, "Username must be at least 3 characters").max(50, "Username is too long").regex(/^[a-z0-9-]+$/, "Username must be lowercase alphanumeric with hyphens").optional(),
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