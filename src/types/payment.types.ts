export type PaymentStatus = "initiated" | "pending" | "successful" | "failed" | "cancelled" | "reversed";
export type PaymentPurpose = "listing_fee" | "credit_bundle" | "featured_upgrade" | "business_subscription" | "renewal";
export type FulfilmentStatus = "pending" | "fulfilled" | "failed";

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
  fulfilment_status: FulfilmentStatus;
  pricing_snapshot: Record<string, unknown> | null;
  idempotency_key: string | null;
  phone: string | null;
  confirmed_at: string | null;
  provider_request_id: string | null;
  payment_provider: string;
  correlation_id: string | null;
  created_at: string;
  updated_at: string;
};

export type InitiatePaymentInput = {
  listing_id?: string;
  credit_bundle_id?: string;
  credit_package_id?: string;
  featured_listing_id?: string;
  business_package?: "starter" | "growth" | "premium";
  renewal_listing_id?: string;
  buyer_request_id?: string;
  feeAmount?: number;
  publish_listing_id?: string;
  /** Override the profile phone number for M-Pesa STK push. */
  phone_number?: string;
};

export type CreditPackage = {
  id: string;
  bracket_id: string;
  credits: number;
  price: number;
  currency: string;
  display_name: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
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

export type CallbackEvent = {
  id: string;
  payment_id: string | null;
  provider_checkout_id: string | null;
  payload_hash: string;
  raw_payload: Record<string, unknown>;
  verified: boolean;
  result_code: string | null;
  result_desc: string | null;
  created_at: string;
};