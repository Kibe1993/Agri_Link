import { getSupabaseServer, getSupabaseServiceRole } from "@/lib/supabase/server";
import { stkPush, queryStkPush } from "@/lib/daraja-client";
import { parseDarajaCallback } from "@/schemas/callback.schema";
import type { ParsedDarajaCallback } from "@/types/daraja.types";
import type { Payment, PaymentPurpose, PricingConfig, InitiatePaymentInput, InitiatePaymentResult } from "@/types/payment.types";
import type { Database } from "@/types/database.types";
import type { Session } from "@/types/auth.types";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";
import { CREDIT_BUNDLES } from "@/types/payment.types";
import { recordStatusChange } from "@/services/listing.service";

type PaymentInsert = Database["public"]["Tables"]["payment"]["Insert"];
type PaymentUpdate = Database["public"]["Tables"]["payment"]["Update"];
type ListingCreditInsert = Database["public"]["Tables"]["listing_credit"]["Insert"];
type CreditTransactionInsert = Database["public"]["Tables"]["credit_transaction"]["Insert"];

export async function getPricingConfig(): Promise<Map<string, number>> {
  const supabase = await getSupabaseServer();
  const { data, error } = await supabase.from("pricing_config").select("key, value");
  if (error || !data) throw new Error("Failed to load pricing config");
  const map = new Map<string, number>();
  for (const row of data as Pick<PricingConfig, "key" | "value">[]) {
    map.set(row.key, Number(row.value));
  }
  return map;
}

export async function calculateFee(
  purpose: PaymentPurpose,
  context?: { bundleId?: string; package?: string },
): Promise<number> {
  const pricing = await getPricingConfig();
  switch (purpose) {
    case "listing_fee":
      return pricing.get("listing_fee_standard") ?? 100;
    case "featured_upgrade":
      return pricing.get("featured_upgrade") ?? 200;
    case "renewal":
      return pricing.get("listing_renewal_fee") ?? 100;
    case "credit_bundle": {
      const bundle = CREDIT_BUNDLES.find((b) => b.id === context?.bundleId);
      if (!bundle) throw new NotFoundError("Unknown credit bundle");
      return bundle.price;
    }
    case "business_subscription": {
      const pkg = context?.package ?? "starter";
      return pricing.get(`package_${pkg}`) ?? 500;
    }
  }
}

export async function initiatePayment(
  session: Session,
  input: InitiatePaymentInput,
): Promise<InitiatePaymentResult> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseServer();

  let purpose: PaymentPurpose;
  let listingId: string | null = null;
  let amount: number;
  let metadata: Record<string, unknown> = {};
  let accountRef: string;
  let desc: string;

  if (input.listing_id) {
    purpose = "listing_fee";
    listingId = input.listing_id;
    amount = await calculateFee("listing_fee");
    accountRef = input.listing_id.slice(0, 12);
    desc = "Listing fee";

    const { data: existing } = await supabase
      .from("payment")
      .select("id")
      .eq("listing_id", input.listing_id)
      .eq("payment_purpose", "listing_fee")
      .in("status", ["initiated", "pending", "successful"])
      .maybeSingle();
    if (existing) throw new AuthorizationError("Payment already in progress or completed", 409);
  } else if (input.credit_bundle_id) {
    purpose = "credit_bundle";
    amount = await calculateFee("credit_bundle", { bundleId: input.credit_bundle_id });
    metadata = { bundle_id: input.credit_bundle_id };
    accountRef = session.profile.id.slice(0, 12);
    desc = "Credit bundle";
  } else if (input.featured_listing_id) {
    purpose = "featured_upgrade";
    listingId = input.featured_listing_id;
    amount = await calculateFee("featured_upgrade");
    accountRef = input.featured_listing_id.slice(0, 12);
    desc = "Featured upgrade";
  } else if (input.business_package) {
    purpose = "business_subscription";
    amount = await calculateFee("business_subscription", { package: input.business_package });
    metadata = { package: input.business_package };
    accountRef = session.profile.id.slice(0, 12);
    desc = "Business package";
  } else if (input.renewal_listing_id) {
    purpose = "renewal";
    listingId = input.renewal_listing_id;
    amount = await calculateFee("renewal");
    accountRef = input.renewal_listing_id.slice(0, 12);
    desc = "Listing renewal";
  } else {
    throw new AuthorizationError("Invalid payment request", 422);
  }

  const phone = session.profile.phone_number;
  if (!phone) throw new AuthorizationError("Phone number required for M-Pesa payment", 400);

  const insertValue: PaymentInsert = {
    profile_id: session.profile.id,
    listing_id: listingId,
    amount,
    currency: "KES",
    status: "initiated",
    payment_purpose: purpose,
    metadata,
  };

  const { data: payment, error: insertError } = await supabase
    .from("payment")
    .insert(insertValue)
    .select("*")
    .single();
  if (insertError || !payment) throw new Error(`Failed to create payment: ${insertError?.message ?? "unknown"}`);
  const paymentRow = payment as Payment;

  try {
    const stkResponse = await stkPush(phone, amount, accountRef, desc);

    const updateValue: PaymentUpdate = {
      status: "pending",
      provider_checkout_id: stkResponse.CheckoutRequestID,
    };
    await supabase.from("payment").update(updateValue).eq("id", paymentRow.id);

    return {
      paymentId: paymentRow.id,
      checkoutRequestId: stkResponse.CheckoutRequestID,
      customerMessage: stkResponse.CustomerMessage,
    };
  } catch (error) {
    const failUpdate: PaymentUpdate = {
      status: "failed",
      failure_reason: error instanceof Error ? error.message : "STK Push failed",
    };
    await supabase.from("payment").update(failUpdate).eq("id", paymentRow.id);
    throw new Error(`Payment initiation failed: ${error instanceof Error ? error.message : "unknown"}`);
  }
}

export async function processCallback(rawPayload: unknown): Promise<void> {
  let parsed: ParsedDarajaCallback;
  try {
    parsed = parseDarajaCallback(rawPayload);
  } catch {
    return;
  }

  const supabase = await getSupabaseServiceRole();

  const { data: payment } = await supabase
    .from("payment")
    .select("*")
    .eq("provider_checkout_id", parsed.checkoutRequestId)
    .maybeSingle();

  if (!payment) return;
  const paymentRow = payment as Payment;

  if (!parsed.isSuccess) {
    await supabase
      .from("payment")
      .update({
        status: "failed",
        failure_reason: parsed.resultDesc,
      })
      .eq("id", paymentRow.id);
    return;
  }

  const { data: updated, error: updateError } = await supabase
    .from("payment")
    .update({
      status: "successful",
      provider_receipt_number: parsed.mpesaReceiptNumber,
    })
    .eq("id", paymentRow.id)
    .is("provider_receipt_number", null)
    .select("*")
    .maybeSingle();

  if (updateError || !updated) return;

  await fulfilPayment(paymentRow);
}

async function fulfilPayment(payment: Payment): Promise<void> {
  const supabase = await getSupabaseServiceRole();

  switch (payment.payment_purpose) {
    case "listing_fee": {
      if (!payment.listing_id) return;
      const pricing = await getPricingConfig();
      const durationDays = pricing.get("listing_duration_days") ?? 30;
      const expiresAt = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString();

      const { data: listing } = await supabase
        .from("listing")
        .select("status")
        .eq("id", payment.listing_id)
        .maybeSingle();

      if (!listing) return;
      const fromStatus = (listing as { status: string }).status as Payment["status"];

      await supabase
        .from("listing")
        .update({
          status: "pending_review",
          published_at: new Date().toISOString(),
          expires_at: expiresAt,
        })
        .eq("id", payment.listing_id);

      await recordStatusChange(payment.listing_id, fromStatus as never, "pending_review", "system", "Payment confirmed");
      break;
    }
    case "credit_bundle": {
      const bundleId = (payment.metadata as { bundle_id?: string }).bundle_id;
      const bundle = CREDIT_BUNDLES.find((b) => b.id === bundleId);
      if (!bundle) return;

      const creditInsert: ListingCreditInsert = {
        profile_id: payment.profile_id,
        payment_id: payment.id,
        credits_purchased: bundle.credits,
        credits_remaining: bundle.credits,
      };
      const { data: credit } = await supabase
        .from("listing_credit")
        .insert(creditInsert)
        .select("*")
        .single();
      if (!credit) return;

      const txnInsert: CreditTransactionInsert = {
        credit_id: (credit as { id: string }).id,
        transaction_type: "purchase",
        amount: bundle.credits,
      };
      await supabase.from("credit_transaction").insert(txnInsert);
      break;
    }
    case "featured_upgrade": {
      if (!payment.listing_id) return;
      await supabase
        .from("listing")
        .update({ is_featured: true })
        .eq("id", payment.listing_id);
      break;
    }
    case "renewal": {
      if (!payment.listing_id) return;
      const pricing = await getPricingConfig();
      const durationDays = pricing.get("listing_duration_days") ?? 30;
      const expiresAt = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString();
      await supabase
        .from("listing")
        .update({ expires_at: expiresAt, status: "active" })
        .eq("id", payment.listing_id);
      break;
    }
    case "business_subscription": {
      const pkg = (payment.metadata as { package?: string }).package ?? "starter";
      await supabase
        .from("business_profile")
        .update({ verification_status: "verified" })
        .eq("profile_id", payment.profile_id);
      break;
    }
  }
}

export async function reconcilePayment(paymentId: string): Promise<void> {
  const supabase = await getSupabaseServiceRole();
  const { data: payment } = await supabase
    .from("payment")
    .select("*")
    .eq("id", paymentId)
    .eq("status", "pending")
    .maybeSingle();

  if (!payment) return;
  const paymentRow = payment as Payment;
  if (!paymentRow.provider_checkout_id) return;

  try {
    const result = await queryStkPush(paymentRow.provider_checkout_id);
    const resultCode = parseInt(result.ResultCode, 10);

    if (resultCode === 0) {
      await processCallback({
        stkCallback: {
          MerchantRequestID: result.MerchantRequestID,
          CheckoutRequestID: result.CheckoutRequestID,
          ResultCode: 0,
          ResultDesc: result.ResultDesc,
        },
      });
    } else {
      await supabase
        .from("payment")
        .update({
          status: "failed",
          failure_reason: result.ResultDesc,
        })
        .eq("id", paymentId);
    }
  } catch {
    // Daraja query failed — leave as pending for next reconciliation
  }
}

export async function getPaymentById(paymentId: string): Promise<Payment | null> {
  const supabase = await getSupabaseServer();
  const { data } = await supabase
    .from("payment")
    .select("*")
    .eq("id", paymentId)
    .maybeSingle();
  return (data as Payment | null) ?? null;
}

export async function getPendingPaymentsOlderThan(minutes: number): Promise<Payment[]> {
  const supabase = await getSupabaseServiceRole();
  const cutoff = new Date(Date.now() - minutes * 60 * 1000).toISOString();
  const { data } = await supabase
    .from("payment")
    .select("*")
    .eq("status", "pending")
    .lt("updated_at", cutoff);
  return (data as Payment[] | null) ?? [];
}
export async function getSellerPayments(session: Session): Promise<Payment[]> {
  if (!session.profile) return [];
  const supabase = await getSupabaseServer();
  const { data } = await supabase
    .from("payment")
    .select("*")
    .eq("profile_id", session.profile.id)
    .order("created_at", { ascending: false });
  return (data as Payment[] | null) ?? [];
}