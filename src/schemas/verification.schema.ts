import { z } from "zod";

export const verificationTypeSchema = z.enum(["business", "professional", "institution"]);

export const verificationSubmissionStatusSchema = z.enum([
  "draft",
  "submitted",
  "under_review",
  "approved",
  "rejected",
  "corrections_required",
  "resubmitted",
  "expired",
]);

export const verificationReviewDecisionSchema = z.enum([
  "approved",
  "rejected",
  "corrections_requested",
]);

export const createVerificationSubmissionSchema = z.object({
  verification_type: verificationTypeSchema,
  organisation_id: z.string().uuid().optional().nullable(),
  category_id: z.string().uuid().optional().nullable(),
  evidence: z.array(z.object({
    type: z.string().min(1),
    description: z.string().min(1).max(2000),
    value: z.string().max(500).optional().nullable(),
  })).default([]),
  evidence_documents: z.array(z.string().min(1)).default([]),
}).refine(
  (data) => data.verification_type !== "institution" || data.organisation_id,
  { message: "organisation_id is required for institution verification", path: ["organisation_id"] },
);

export type CreateVerificationSubmissionInput = z.infer<typeof createVerificationSubmissionSchema>;

export const updateVerificationSubmissionForCorrectionSchema = z.object({
  evidence: z.array(z.object({
    type: z.string().min(1),
    description: z.string().min(1).max(2000),
    value: z.string().max(500).optional().nullable(),
  })).optional(),
  evidence_documents: z.array(z.string().min(1)).optional(),
}).refine(
  (data) => data.evidence !== undefined || data.evidence_documents !== undefined,
  { message: "At least one of evidence or evidence_documents must be provided" },
);

export type UpdateVerificationSubmissionForCorrectionInput = z.infer<typeof updateVerificationSubmissionForCorrectionSchema>;

export const reviewVerificationSchema = z.object({
  decision: verificationReviewDecisionSchema,
  notes: z.string().max(2000).optional().nullable(),
  corrections_note: z.string().max(2000).optional().nullable(),
}).refine(
  (data) => data.decision !== "corrections_requested" || (data.corrections_note && data.corrections_note.length > 0),
  { message: "corrections_note is required when decision is corrections_requested", path: ["corrections_note"] },
);

export type ReviewVerificationInput = z.infer<typeof reviewVerificationSchema>;

export const verificationSubmissionFiltersSchema = z.object({
  status: verificationSubmissionStatusSchema.optional(),
  verification_type: verificationTypeSchema.optional(),
  organisation_id: z.string().uuid().optional(),
  page: z.number().int().positive().default(1),
  pageSize: z.number().int().positive().max(50).default(20),
});

export type VerificationSubmissionFilters = z.infer<typeof verificationSubmissionFiltersSchema>;