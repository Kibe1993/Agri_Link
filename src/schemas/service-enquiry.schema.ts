import { z } from "zod";

export const contactMethodSchema = z.enum(["telephone", "whatsapp"]);

export const serviceEnquiryStatusSchema = z.enum(["pending", "responded", "closed"]);

export const createServiceEnquirySchema = z.object({
  service_offering_id: z.string().uuid("Valid service offering is required"),
  message: z.string().min(10, "Message must be at least 10 characters").max(5000, "Message must be at most 5000 characters"),
  contact_method: contactMethodSchema.default("telephone"),
});

export type CreateServiceEnquiryInput = z.infer<typeof createServiceEnquirySchema>;

export const respondToEnquirySchema = z.object({
  provider_response: z.string().min(1, "Response cannot be empty").max(5000, "Response must be at most 5000 characters"),
});

export type RespondToEnquiryInput = z.infer<typeof respondToEnquirySchema>;

export const serviceEnquiryFiltersSchema = z.object({
  status: serviceEnquiryStatusSchema.optional(),
  page: z.number().int().positive().default(1),
  pageSize: z.number().int().positive().max(50).default(20),
});

export type ServiceEnquiryFilters = z.infer<typeof serviceEnquiryFiltersSchema>;