import { z } from "zod";

export const institutionTypeSchema = z.enum([
  "sacco",
  "bank",
  "microfinance",
  "insurance",
  "cooperative",
  "development_organisation",
  "programme",
]);

export const createInstitutionSchema = z.object({
  name: z.string().min(1, "Institution name is required").max(200),
  organisation_type: institutionTypeSchema,
  description: z.string().max(2000).optional().nullable(),
  email: z.string().email("Valid email is required").optional().nullable(),
  phone: z.string().min(10, "Valid phone is required").max(20).optional().nullable(),
  location_text: z.string().max(300).optional().nullable(),
  website: z.string().url("Valid website URL is required").optional().nullable(),
  registration_number: z.string().max(100).optional().nullable(),
  business_type: z.string().max(100).optional().nullable(),
});

export type CreateInstitutionInput = z.infer<typeof createInstitutionSchema>;

export const updateInstitutionSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional().nullable(),
  email: z.string().email().optional().nullable(),
  phone: z.string().min(10).max(20).optional().nullable(),
  location_text: z.string().max(300).optional().nullable(),
  website: z.string().url().optional().nullable(),
  registration_number: z.string().max(100).optional().nullable(),
  logo_url: z.string().url().optional().nullable(),
});

export type UpdateInstitutionInput = z.infer<typeof updateInstitutionSchema>;