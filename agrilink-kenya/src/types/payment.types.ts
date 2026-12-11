export type PaymentStatus = "initiated" | "pending" | "successful" | "failed" | "cancelled" | "reversed";
export type PaymentPurpose = "listing_fee" | "credit_bundle" | "featured_upgrade" | "business_subscription" | "renewal";

export type Payment = {
  id: string;
  profile_id: string;
  listing_id: string | null;
  amount: number;
  currency: string;
  status: PaymentStatus;
  payment_purpose: PaymentPurpose;
  provider_receipt_number: string | null;
  provider_checkout_id: string | null;
  failure_reason: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type InitiatePaymentInput = {
  listing_id?: string;
  credit_bundle_id?: string;
  featured_listing_id?: string;
  business_package?: "starter" | "growth" | "premium";
  renewal_listing_id?: string;
};

export type InitiatePaymentResult = {
  paymentId: string;
  checkoutRequestId: string;
  customerMessage: string;
};

export type PricingConfig = {
  key: string;
  value: number;
  description: string | null;
};

export type CreditBundle = {
  id: string;
  credits: number;
  price: number;
  label: string;
};

export const CREDIT_BUNDLES: CreditBundle[] = [
  { id: "credit_bundle_5", credits: 5, price: 400, label: "5 Credits" },
  { id: "credit_bundle_10", credits: 10, price: 700, label: "10 Credits" },
  { id: "credit_bundle_20", credits: 20, price: 1200, label: "20 Credits" },
];