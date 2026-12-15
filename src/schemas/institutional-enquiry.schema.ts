import { z } from "zod";

export const contactMethodSchema = z.enum(["telephone", "whatsapp"]);

export const createInstitutionalEnquirySchema = z.object({
  institutional_offering_id: z.string().uuid("Valid institutional offering is required"),
  message: z.string().min(10, "Message must be at least 10 characters").max(5000, "Message must be at most 5000 characters"),
  contact_method: contactMethodSchema.default("telephone"),
});

export type CreateInstitutionalEnquiryInput = z.infer<typeof createInstitutionalEnquirySchema>;

export const respondToInstitutionalEnquirySchema = z.object({
  provider_response: z.string().min(1, "Response cannot be empty").max(5000, "Response must be at most 5000 characters"),
});

export type RespondToInstitutionalEnquiryInput = z.infer<typeof respondToInstitutionalEnquirySchema>;