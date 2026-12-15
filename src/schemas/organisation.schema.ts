import { z } from "zod";

export const organisationTypeSchema = z.enum([
  "business",
  "supplier",
  "professional_practice",
  "veterinary_clinic",
  "sacco",
  "bank",
  "microfinance",
  "insurance",
  "cooperative",
  "development_organisation",
  "programme",
]);

export const organisationStatusSchema = z.enum(["active", "suspended", "dissolved"]);

export const verificationStatusSchema = z.enum([
  "pending",
  "verified",
  "rejected",
  "unverified",
  "pending_verification",
  "suspended",
]);

export const createOrganisationSchema = z.object({
  name: z.string().min(1, "Organisation name is required").max(200, "Name too long"),
  slug: z
    .string()
    .regex(/^[a-z0-9-]+$/, "Slug must contain only lowercase letters, numbers, and hyphens")
    .min(1)
    .max(100),
  description: z.string().max(2000).optional().nullable(),
  logo_url: z.string().url().optional().nullable(),
  organisation_type: organisationTypeSchema,
  business_type: z.string().max(100).optional().nullable(),
  phone: z.string().min(10).optional().nullable(),
  email: z.string().email().optional().nullable(),
  website: z.string().url().optional().nullable(),
  location_text: z.string().max(300).optional().nullable(),
  county_id: z.string().uuid().optional().nullable(),
  registration_number: z.string().max(100).optional().nullable(),
  metadata: z.record(z.string(), z.unknown()).optional().nullable(),
});

export type CreateOrganisationInput = z.infer<typeof createOrganisationSchema>;

export const updateOrganisationSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  slug: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .min(1)
    .max(100)
    .optional(),
  description: z.string().max(2000).optional().nullable(),
  logo_url: z.string().url().optional().nullable(),
  business_type: z.string().max(100).optional().nullable(),
  phone: z.string().min(10).optional().nullable(),
  email: z.string().email().optional().nullable(),
  website: z.string().url().optional().nullable(),
  location_text: z.string().max(300).optional().nullable(),
  county_id: z.string().uuid().optional().nullable(),
  registration_number: z.string().max(100).optional().nullable(),
  metadata: z.record(z.string(), z.unknown()).optional().nullable(),
});

export type UpdateOrganisationInput = z.infer<typeof updateOrganisationSchema>;

export const listOrganisationsQuerySchema = z.object({
  organisation_type: organisationTypeSchema.optional(),
  status: organisationStatusSchema.optional(),
  verification_status: verificationStatusSchema.optional(),
  county_id: z.string().uuid().optional(),
  search: z.string().max(200).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type ListOrganisationsQuery = z.infer<typeof listOrganisationsQuerySchema>;