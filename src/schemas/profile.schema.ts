import { z } from "zod";

export const accountTypeSchema = z.enum(["individual", "business", "service_provider"]);
export const capabilitySchema = z.enum([
  "buyer",
  "individual_seller",
  "business_seller",
  "service_provider",
  "supplier",
  "institution_representative",
  "organisation_administrator",
]);

export const onboardingSchema = z.object({
  full_name: z.string().min(2, "Full name is required"),
  phone_number: z.string().min(10, "Valid phone number is required"),
  email: z.string().email("Valid email is required"),
  county_id: z.string().uuid("Valid county is required"),
  locality: z.string().min(1, "Town or locality is required"),
  account_type: accountTypeSchema,
  capabilities: z.array(capabilitySchema).min(1, "Select at least one capability"),
  profile_image_url: z.string().url().optional().nullable(),
  business: z
    .object({
      business_name: z.string().min(2),
      business_description: z.string().optional().nullable(),
      business_phone: z.string().min(10),
      business_email: z.string().email(),
      business_location: z.string().min(2),
      business_type: z.string().min(2),
    })
    .optional()
    .nullable(),
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;

export const profileUpdateSchema = z.object({
  full_name: z.string().min(2).optional().nullable(),
  phone_number: z.string().min(10).optional().nullable(),
  email: z.string().email().optional().nullable(),
  county_id: z.string().uuid().optional().nullable(),
  locality: z.string().min(1).optional().nullable(),
  profile_image_url: z.string().url().optional().nullable(),
  profile_description: z.string().max(500).optional().nullable(),
  whatsapp_number: z.string().min(10).optional().nullable(),
  agricultural_operating_location: z.string().optional().nullable(),
});

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;

export const businessProfileUpdateSchema = z.object({
  business_name: z.string().min(2),
  business_description: z.string().optional().nullable(),
  business_phone: z.string().min(10),
  business_email: z.string().email(),
  business_location: z.string().min(2),
  business_type: z.string().min(2),
});

export type BusinessProfileUpdateInput = z.infer<typeof businessProfileUpdateSchema>;