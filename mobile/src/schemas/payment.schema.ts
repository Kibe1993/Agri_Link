import { z } from "zod";

export const initiatePaymentSchema = z.object({
  listing_id: z.string().uuid().optional(),
  credit_bundle_id: z.string().uuid().optional(),
  credit_package_id: z.string().uuid().optional(),
  featured_listing_id: z.string().uuid().optional(),
  business_package: z.enum(["starter", "growth", "premium"]).optional(),
  renewal_listing_id: z.string().uuid().optional(),
  buyer_request_id: z.string().uuid().optional(),
  feeAmount: z.number().positive().optional(),
  publish_listing_id: z.string().uuid().optional(),
}).refine(
  (data) =>
    data.listing_id !== undefined ||
    data.credit_bundle_id !== undefined ||
    data.credit_package_id !== undefined ||
    data.featured_listing_id !== undefined ||
    data.business_package !== undefined ||
    data.renewal_listing_id !== undefined ||
    data.buyer_request_id !== undefined ||
    data.publish_listing_id !== undefined,
  { message: "At least one payment target must be specified" },
);

export type InitiatePaymentInput = z.infer<typeof initiatePaymentSchema>;

export const initiatePaymentResultSchema = z.object({
  paymentId: z.string().min(1),
  checkoutRequestId: z.string().min(1),
  customerMessage: z.string(),
});

export type InitiatePaymentResult = z.infer<typeof initiatePaymentResultSchema>;