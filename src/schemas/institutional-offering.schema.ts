import { z } from "zod";

export const institutionalOfferingTypeSchema = z.enum([
  "loan",
  "financing_programme",
  "savings_product",
  "insurance_product",
  "cooperative_programme",
  "grant_initiative",
]);

export const applicationMethodSchema = z.enum([
  "external_redirect",
  "contact_enquiry",
]);

export const enquiryMethodSchema = z.enum(["telephone", "whatsapp"]);

export const createInstitutionalOfferingSchema = z
  .object({
    title: z
      .string()
      .min(3, "Title must be at least 3 characters")
      .max(200, "Title must be 200 characters or less"),
    organisation_id: z.string().uuid("Valid organisation is required"),
    category_id: z.string().uuid("Valid category is required"),
    description: z
      .string()
      .max(5000, "Description must be 5000 characters or less")
      .optional()
      .nullable(),
    offering_type: institutionalOfferingTypeSchema,
    eligibility_criteria: z.array(z.string()).default([]),
    intended_beneficiaries: z.array(z.string()).default([]),
    geographic_availability: z.array(z.string()).default([]),
    application_requirements: z.array(z.string()).default([]),
    interest_rate_min: z.number().nonnegative().max(100).nullable().optional(),
    interest_rate_max: z.number().nonnegative().max(100).nullable().optional(),
    loan_amount_min: z
      .number()
      .nonnegative()
      .max(1_000_000_000)
      .nullable()
      .optional(),
    loan_amount_max: z
      .number()
      .nonnegative()
      .max(1_000_000_000)
      .nullable()
      .optional(),
    repayment_term_min_months: z.number().int().nonnegative().max(600).nullable().optional(),
    repayment_term_max_months: z.number().int().nonnegative().max(600).nullable().optional(),
    repayment_info: z.string().max(2000).optional().nullable(),
    insurance_coverage: z.record(z.string(), z.unknown()).optional().nullable(),
    fees: z.record(z.string(), z.unknown()).optional().nullable(),
    terms_and_conditions: z.string().max(10_000).optional().nullable(),
    application_method: applicationMethodSchema,
    external_application_url: z.string().url().optional().nullable(),
    contact_instructions: z.string().max(2000).optional().nullable(),
    enquiry_method: enquiryMethodSchema.optional().nullable(),
    contact_phone: z.string().min(10).optional().nullable(),
    contact_email: z.string().email().optional().nullable(),
    attributes: z.record(z.string(), z.unknown()).default({}),
    location_id: z.string().uuid().optional().nullable(),
    expires_at: z.string().datetime().optional().nullable(),
  })
  .refine(
    (data) =>
      data.loan_amount_min === null ||
      data.loan_amount_min === undefined ||
      data.loan_amount_max === null ||
      data.loan_amount_max === undefined ||
      data.loan_amount_max >= data.loan_amount_min,
    {
      message: "loan_amount_max must be greater than or equal to loan_amount_min",
      path: ["loan_amount_max"],
    },
  )
  .refine(
    (data) =>
      data.interest_rate_min === null ||
      data.interest_rate_min === undefined ||
      data.interest_rate_max === null ||
      data.interest_rate_max === undefined ||
      data.interest_rate_max >= data.interest_rate_min,
    {
      message: "interest_rate_max must be greater than or equal to interest_rate_min",
      path: ["interest_rate_max"],
    },
  )
  .refine(
    (data) =>
      data.repayment_term_min_months === null ||
      data.repayment_term_min_months === undefined ||
      data.repayment_term_max_months === null ||
      data.repayment_term_max_months === undefined ||
      data.repayment_term_max_months >= data.repayment_term_min_months,
    {
      message:
        "repayment_term_max_months must be greater than or equal to repayment_term_min_months",
      path: ["repayment_term_max_months"],
    },
  )
  .refine(
    (data) =>
      data.application_method !== "external_redirect" ||
      (data.external_application_url !== null &&
        data.external_application_url !== undefined),
    {
      message: "external_application_url is required when application_method is external_redirect",
      path: ["external_application_url"],
    },
  );

export type CreateInstitutionalOfferingInput = z.infer<
  typeof createInstitutionalOfferingSchema
>;

export const updateInstitutionalOfferingSchema = z
  .object({
    title: z.string().min(3).max(200).optional(),
    organisation_id: z.string().uuid().optional(),
    category_id: z.string().uuid().optional(),
    description: z.string().max(5000).optional().nullable(),
    offering_type: institutionalOfferingTypeSchema.optional(),
    eligibility_criteria: z.array(z.string()).optional(),
    intended_beneficiaries: z.array(z.string()).optional(),
    geographic_availability: z.array(z.string()).optional(),
    application_requirements: z.array(z.string()).optional(),
    interest_rate_min: z.number().nonnegative().max(100).nullable().optional(),
    interest_rate_max: z.number().nonnegative().max(100).nullable().optional(),
    loan_amount_min: z
      .number()
      .nonnegative()
      .max(1_000_000_000)
      .nullable()
      .optional(),
    loan_amount_max: z
      .number()
      .nonnegative()
      .max(1_000_000_000)
      .nullable()
      .optional(),
    repayment_term_min_months: z.number().int().nonnegative().max(600).nullable().optional(),
    repayment_term_max_months: z.number().int().nonnegative().max(600).nullable().optional(),
    repayment_info: z.string().max(2000).optional().nullable(),
    insurance_coverage: z.record(z.string(), z.unknown()).optional().nullable(),
    fees: z.record(z.string(), z.unknown()).optional().nullable(),
    terms_and_conditions: z.string().max(10_000).optional().nullable(),
    application_method: applicationMethodSchema.optional(),
    external_application_url: z.string().url().optional().nullable(),
    contact_instructions: z.string().max(2000).optional().nullable(),
    enquiry_method: enquiryMethodSchema.optional().nullable(),
    contact_phone: z.string().min(10).optional().nullable(),
    contact_email: z.string().email().optional().nullable(),
    attributes: z.record(z.string(), z.unknown()).optional(),
    location_id: z.string().uuid().optional().nullable(),
    expires_at: z.string().datetime().optional().nullable(),
  })
  .refine(
    (data) =>
      data.loan_amount_min === null ||
      data.loan_amount_min === undefined ||
      data.loan_amount_max === null ||
      data.loan_amount_max === undefined ||
      data.loan_amount_max >= data.loan_amount_min,
    {
      message: "loan_amount_max must be greater than or equal to loan_amount_min",
      path: ["loan_amount_max"],
    },
  )
  .refine(
    (data) =>
      data.interest_rate_min === null ||
      data.interest_rate_min === undefined ||
      data.interest_rate_max === null ||
      data.interest_rate_max === undefined ||
      data.interest_rate_max >= data.interest_rate_min,
    {
      message: "interest_rate_max must be greater than or equal to interest_rate_min",
      path: ["interest_rate_max"],
    },
  )
  .refine(
    (data) =>
      data.repayment_term_min_months === null ||
      data.repayment_term_min_months === undefined ||
      data.repayment_term_max_months === null ||
      data.repayment_term_max_months === undefined ||
      data.repayment_term_max_months >= data.repayment_term_min_months,
    {
      message:
        "repayment_term_max_months must be greater than or equal to repayment_term_min_months",
      path: ["repayment_term_max_months"],
    },
  );

export type UpdateInstitutionalOfferingInput = z.infer<
  typeof updateInstitutionalOfferingSchema
>;

export const listInstitutionalOfferingsQuerySchema = z.object({
  category_id: z.string().uuid().optional(),
  offering_type: institutionalOfferingTypeSchema.optional(),
  status: z.enum([
    "draft",
    "awaiting_payment",
    "pending_review",
    "active",
    "rejected",
    "paused",
    "suspended",
    "archived",
  ]).optional(),
  organisation_id: z.string().uuid().optional(),
  application_method: applicationMethodSchema.optional(),
  search: z.string().max(200).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type ListInstitutionalOfferingsQuery = z.infer<
  typeof listInstitutionalOfferingsQuerySchema
>;