import { z } from "zod";

export const capabilitySelectionSchema = z.object({
  capabilities: z
    .array(
      z.enum([
        "buyer",
        "individual_seller",
        "business_seller",
        "service_provider",
        "supplier",
        "institution_representative",
      ]),
    )
    .min(1, "Select at least one capability")
    .default(["buyer"]),
});

export type CapabilitySelectionInput = z.infer<typeof capabilitySelectionSchema>;

export const buyerOnboardingSchema = z.object({
  full_name: z.string().min(1, "Full name is required").max(200),
  phone_number: z.string().min(10, "Valid phone number is required").max(20),
  email: z.string().email("Valid email is required").optional(),
  county_id: z.string().uuid("Valid county is required"),
  locality: z.string().max(200).optional().nullable(),
});

export type BuyerOnboardingInput = z.infer<typeof buyerOnboardingSchema>;

export const sellerOnboardingSchema = buyerOnboardingSchema.extend({
  business_name: z.string().min(1).max(200).optional(),
  business_type: z.string().max(100).optional().nullable(),
  business_phone: z.string().min(10).max(20).optional().nullable(),
  business_email: z.string().email().optional().nullable(),
  business_location: z.string().max(300).optional().nullable(),
  business_description: z.string().max(2000).optional().nullable(),
});

export type SellerOnboardingInput = z.infer<typeof sellerOnboardingSchema>;

export const supplierOnboardingSchema = sellerOnboardingSchema.extend({
  business_name: z.string().min(1, "Business name is required").max(200),
  business_description: z.string().max(2000).optional().nullable(),
  business_phone: z.string().min(10, "Business phone is required").max(20),
  business_email: z.string().email("Valid business email is required"),
  business_location: z.string().min(1, "Business location is required").max(300),
  supplied_categories: z.array(z.string().uuid()).optional(),
});

export type SupplierOnboardingInput = z.infer<typeof supplierOnboardingSchema>;

export const professionalOnboardingSchema = buyerOnboardingSchema.extend({
  specialisation: z.string().min(1, "Specialisation is required").max(200),
  qualifications: z.string().max(2000).optional().nullable(),
  certifications: z.string().max(2000).optional().nullable(),
  registration_number: z.string().max(100).optional().nullable(),
  years_of_experience: z.number().int().nonnegative().max(80).optional().nullable(),
  service_coverage_areas: z.array(z.string()).optional(),
});

export type ProfessionalOnboardingInput = z.infer<typeof professionalOnboardingSchema>;

export const institutionOnboardingSchema = z.object({
  organisation_id: z.string().uuid("Organisation is required"),
  role_in_organisation: z.string().min(1).max(200),
  contact_phone: z.string().min(10, "Contact phone is required").max(20),
  contact_email: z.string().email("Valid contact email is required"),
});

export type InstitutionOnboardingInput = z.infer<typeof institutionOnboardingSchema>;

export const progressiveOnboardingSchema = z.object({
  capabilities: capabilitySelectionSchema.shape.capabilities,
  full_name: z.string().min(1).max(200),
  phone_number: z.string().min(10).max(20),
  email: z.string().email().optional(),
  county_id: z.string().uuid(),
  locality: z.string().max(200).optional().nullable(),
  account_type: z.enum(["individual", "business", "service_provider"]).default("individual"),
  business: z
    .object({
      business_name: z.string().min(1).max(200),
      business_type: z.string().max(100).optional().nullable(),
      business_phone: z.string().min(10).max(20),
      business_email: z.string().email(),
      business_location: z.string().max(300).optional().nullable(),
      business_description: z.string().max(2000).optional().nullable(),
    })
    .nullable()
    .optional(),
  specialisation: z.string().max(200).optional().nullable(),
  qualifications: z.string().max(2000).optional().nullable(),
  service_coverage_areas: z.array(z.string()).optional(),
});

export type ProgressiveOnboardingInput = z.infer<typeof progressiveOnboardingSchema>;