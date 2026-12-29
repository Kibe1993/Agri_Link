import { getSupabasePublic } from "@/lib/supabase/public";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { stkPush, queryStkPush, requestReversal } from "@/lib/daraja-client";
import { parseDarajaCallback } from "@/schemas/callback.schema";
import type { ParsedDarajaCallback, DarajaQueryResponse } from "@/types/daraja.types";
import type { Payment, PaymentPurpose, PricingConfig, InitiatePaymentInput, InitiatePaymentResult, CreditBundle, CallbackEvent } from "@/types/payment.types";
import type { Database } from "@/types/database.types";
import type { Session } from "@/types/auth.types";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";
import { getListingById } from "@/services/listing.service";
import { getCreditPackageById } from "@/services/credit-package.service";
import { createNotification } from "@/services/notification.service";
import { getEnv } from "@/lib/env";
import { logInfo, logError } from "@/lib/logger";
import { createHash, randomUUID } from "crypto";

type PaymentInsert = Database["public"]["Tables"]["payment"]["Insert"];
type PaymentUpdate = Database["public"]["Tables"]["payment"]["Update"];
type CallbackEventInsert = Database["public"]["Tables"]["callback_event"]["Insert"];

export async function getPricingConfig(): Promise<Map<string, number>> {
  const supabase = await getSupabasePublic();
  const { data, error } = await supabase.from("pricing_config").select("key, value");
  if (error || !data) throw new Error("Failed to load pricing config");
  const map = new Map<string, number>();
  for (const row of data as Pick<PricingConfig, "key" | "value">[]) {
    map.set(row.key, Number(row.value));
  }
  return map;
}

export async function getCreditBundles(): Promise<CreditBundle[]> {
  const pricing = await getPricingConfig();
  const bundleIds = ["credit_bundle_5", "credit_bundle_10", "credit_bundle_20"];
  return bundleIds.map((id) => {
    const credits = pricing.get(`${id}_credits`) ?? parseInt(id.split("_").pop() ?? "0", 10);
    const price = pricing.get(id) ?? 0;
    return { id, credits, price, label: `${credits} Credits` };
  });
}

// calculateFee returns the payment initiation amount. For listing_fee, the
// authoritative source is bracket_token_rate.token_rate (via the listing's
// bracket × activity); pricing_config.listing_fee_standard is the fallback.
// The authorise_publication RPC (migration 161) reads the same source at
// publication time and captures an immutable pricing_snapshot. For non-publication
// purposes (featured_upgrade, renewal, credit_bundle), pricing_config is the source.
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
      const bundles = await getCreditBundles();
      const bundle = bundles.find((b) => b.id === context?.bundleId);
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
  const supabase = await getSupabaseAuthenticated();

  let purpose: PaymentPurpose;
  let listingId: string | null = null;
  let amount: number;
  let metadata: Record<string, unknown> = {};
  let accountRef: string;
  let desc: string;

  if (input.listing_id) {
    purpose = "listing_fee";
    listingId = input.listing_id;
    amount = input.feeAmount ?? await calculateFee("listing_fee");
    accountRef = input.listing_id.slice(0, 12);
    desc = "Listing fee";

    await getListingById(session, input.listing_id);

    const { data: existing } = await supabase
      .from("payment")
      .select("id, status, created_at")
      .eq("listing_id", input.listing_id)
      .eq("payment_purpose", "listing_fee")
      .in("status", ["initiated", "pending", "successful"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existing) {
      const existingRow = existing as { id: string; status: string; created_at: string };
      if (existingRow.status === "successful") {
        throw new AuthorizationError("Payment already in progress or completed", 409);
      }
      const ageMs = Date.now() - new Date(existingRow.created_at).getTime();
      const STK_PUSH_TIMEOUT_MS = 2 * 60 * 1000;
      if (ageMs < STK_PUSH_TIMEOUT_MS) {
        throw new AuthorizationError("Payment already in progress or completed", 409);
      }
      logInfo("payment.stuck.expired", { payment_id: existingRow.id, age_ms: ageMs, previous_status: existingRow.status });
      await supabase
        .from("payment")
        .update({ status: "failed", failure_reason: "STK push timed out — no callback received within 2 minutes" })
        .eq("id", existingRow.id);
    }
  } else if (input.credit_package_id) {
    purpose = "credit_bundle";
    const pkg = await getCreditPackageById(input.credit_package_id);
    if (!pkg) throw new NotFoundError("Credit package not found or inactive");

    const categories = session.profile.marketplace_participation_categories;
    const rulesSupabase = await getSupabaseServiceRole();
    const { data: applicableRules, error: rulesError } = await rulesSupabase.rpc(
      "resolve_credit_rules",
      { p_participation_categories: categories },
    );
    if (rulesError) throw new Error(`Failed to resolve credit package eligibility: ${rulesError.message}`);
    const eligibleBracketIds = new Set(
      ((applicableRules as unknown as { bracket_id: string }[] | null) ?? [])
        .map((rule) => rule.bracket_id),
    );
    if (!eligibleBracketIds.has(pkg.bracket_id)) {
      throw new AuthorizationError("This credit package is not available for your account", 403);
    }

    amount = pkg.price;
    metadata = {
      credit_package_id: input.credit_package_id,
      credit_package_snapshot: {
        bracket_id: pkg.bracket_id,
        credits: pkg.credits,
        price: pkg.price,
        currency: pkg.currency,
        display_name: pkg.display_name,
      },
    };
    if (input.publish_listing_id) {
      listingId = input.publish_listing_id;
      metadata.listing_id = input.publish_listing_id;
    }
    accountRef = session.profile.id.slice(0, 12);
    desc = `Credit package — ${pkg.display_name}`;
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

    await getListingById(session, input.featured_listing_id);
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

    await getListingById(session, input.renewal_listing_id);
  } else if (input.buyer_request_id) {
    purpose = "renewal";
    const pricing = await getPricingConfig();
    const renewalFee = pricing.get("buyer_request_renewal_fee");
    if (renewalFee === undefined) {
      throw new NotFoundError("buyer_request_renewal_fee not configured in pricing_config");
    }
    amount = renewalFee;
    metadata = { buyer_request_id: input.buyer_request_id };
    accountRef = input.buyer_request_id.slice(0, 12);
    desc = "Buyer request renewal";
  } else {
    throw new AuthorizationError("Invalid payment request", 422);
  }

  // Use override phone number if provided, otherwise fall back through
  // phone_number → whatsapp_number → alternative_contact_number on the profile.
  const phone = input.phone_number?.trim() || session.profile.phone_number || session.profile.whatsapp_number || session.profile.alternative_contact_number || null;
  if (!phone) throw new AuthorizationError("Phone number required for M-Pesa payment", 400);

  logInfo("payment.initiate.start", { purpose, listing_id: listingId, amount, phone_prefix: phone.slice(0, 4) });

  const idempotencyKey = randomUUID();
  const pricingSnapshot: Record<string, unknown> = { amount, purpose, ...metadata };

  const insertValue: PaymentInsert = {
    profile_id: session.profile.id,
    listing_id: listingId,
    amount,
    currency: "KES",
    status: "initiated",
    payment_purpose: purpose,
    metadata: metadata as unknown as PaymentInsert["metadata"],
    idempotency_key: idempotencyKey,
    pricing_snapshot: pricingSnapshot as unknown as PaymentInsert["pricing_snapshot"],
    phone,
    payment_provider: "mpesa_daraja",
  };

  const { data: payment, error: insertError } = await supabase
    .from("payment")
    .insert(insertValue)
    .select("*")
    .single();
  if (insertError) {
    if (insertError.code === "23505") {
      throw new AuthorizationError("Payment already in progress or completed", 409);
    }
    throw new Error(`Failed to create payment: ${insertError.message}`);
  }
  const paymentRow = payment as Payment;
  logInfo("payment.row.created", { payment_id: paymentRow.id, purpose, amount });

  try {
    const stkResponse = await stkPush(phone, amount, accountRef, desc);
    logInfo("payment.stkpush.success", { payment_id: paymentRow.id, checkout_request_id: stkResponse.CheckoutRequestID });

    const updateValue: PaymentUpdate = {
      status: "pending",
      provider_checkout_id: stkResponse.CheckoutRequestID,
      provider_request_id: stkResponse.MerchantRequestID,
    };
    await supabase.from("payment").update(updateValue).eq("id", paymentRow.id);

    return {
      paymentId: paymentRow.id,
      checkoutRequestId: stkResponse.CheckoutRequestID,
      customerMessage: stkResponse.CustomerMessage,
    };
  } catch (error) {
    logError("payment.stkpush.failed", { payment_id: paymentRow.id, error: error instanceof Error ? error.message : String(error) });
    const failUpdate: PaymentUpdate = {
      status: "failed",
      failure_reason: error instanceof Error ? error.message : "STK Push failed",
    };
    await supabase.from("payment").update(failUpdate).eq("id", paymentRow.id);
    throw new Error(`Payment initiation failed: ${error instanceof Error ? error.message : "unknown"}`);
  }
}

function computePayloadHash(rawPayload: unknown): string {
  return createHash("sha256").update(JSON.stringify(rawPayload)).digest("hex");
}

async function logCallbackEvent(params: {
  paymentId: string | null;
  checkoutRequestId: string | null;
  payloadHash: string;
  rawPayload: unknown;
  verified: boolean;
  resultCode: string | null;
  resultDesc: string | null;
}): Promise<void> {
  const supabase = await getSupabaseServiceRole();
  const insert: CallbackEventInsert = {
    payment_id: params.paymentId,
    provider_checkout_id: params.checkoutRequestId,
    payload_hash: params.payloadHash,
    raw_payload: params.rawPayload as unknown as CallbackEventInsert["raw_payload"],
    verified: params.verified,
    result_code: params.resultCode,
    result_desc: params.resultDesc,
  };
  await supabase.from("callback_event").insert(insert);
}

async function checkCallbackEvent(payloadHash: string): Promise<boolean> {
  const supabase = await getSupabaseServiceRole();
  const { data } = await supabase
    .from("callback_event")
    .select("id")
    .eq("payload_hash", payloadHash)
    .eq("verified", true)
    .maybeSingle();
  return data !== null;
}

async function verifyAndFulfil(
  payment: Payment,
  queryResult: DarajaQueryResponse,
  receiptNumber?: string | null,
  callbackAmount?: number | null,
): Promise<void> {
  const supabase = await getSupabaseServiceRole();
  const resultCode = parseInt(queryResult.ResultCode, 10);

  if (resultCode !== 0) {
    await supabase
      .from("payment")
      .update({
        status: "failed",
        failure_reason: queryResult.ResultDesc,
      })
      .eq("id", payment.id);
    return;
  }

  if (callbackAmount != null && Number(callbackAmount) !== Number(payment.amount)) {
    await supabase
      .from("payment")
      .update({
        status: "failed",
        failure_reason: "Callback amount does not match the initiated payment amount",
      })
      .eq("id", payment.id);
    return;
  }

  const updateValue: PaymentUpdate = {
    status: "successful",
    confirmed_at: new Date().toISOString(),
  };
  if (receiptNumber) {
    updateValue.provider_receipt_number = receiptNumber;
  }

  await supabase
    .from("payment")
    .update(updateValue)
    .eq("id", payment.id)
    .is("provider_receipt_number", null);

  const { error: rpcError } = await supabase.rpc("fulfil_payment", { p_payment_id: payment.id });
  if (rpcError) {
    const msg = rpcError.message ?? "";
    if (/already fulfilled/i.test(msg)) {
      logInfo("payment.fulfilment.already_fulfilled", { paymentId: payment.id });
    } else {
      logError("payment.fulfilment.failed", { paymentId: payment.id, error: msg });
    }
  }

  // Notify the user that their payment was confirmed
  try {
    await createNotification({
      profileId: payment.profile_id,
      title: "Payment confirmed",
      message: `Your payment of ${payment.amount} ${payment.currency} for ${payment.payment_purpose.replace(/_/g, " ")} was confirmed.`,
      type: "payment_confirmed",
      relatedEntityId: payment.listing_id ?? payment.id,
    });
  } catch {
    // Notification failure must not block payment fulfilment
  }

  if (payment.payment_purpose === "credit_bundle" && payment.metadata?.listing_id) {
    const listingId = payment.metadata.listing_id as string;
    const { error: pubError } = await supabase.rpc("authorise_publication", {
      p_listing_id: listingId,
      p_profile_id: payment.profile_id,
      p_actor: "system",
      p_method: "credits",
    });
    if (pubError) {
      const pubMsg = pubError.message ?? "";
      if (/Publication already satisfied/i.test(pubMsg)) {
        logInfo("payment.fulfilment.credit_publish_already_done", { paymentId: payment.id, listingId });
      } else {
        logError("payment.fulfilment.credit_publish_failed", {
          paymentId: payment.id,
          listingId,
          error: pubMsg,
        });
      }
    } else {
      logInfo("payment.fulfilment.credit_publish_succeeded", { paymentId: payment.id, listingId });
    }
  }

  if (payment.payment_purpose === "renewal" && payment.metadata?.buyer_request_id) {
    const buyerRequestId = payment.metadata.buyer_request_id as string;
    const newExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    const { error: renewalError } = await supabase
      .from("buyer_request")
      .update({ status: "active", expires_at: newExpiry })
      .eq("id", buyerRequestId);
    if (renewalError) {
      console.error("payment.fulfilment.buyer_request_renewal_failed", {
        paymentId: payment.id,
        buyerRequestId,
        error: renewalError.message,
      });
    } else {
      try {
        await createNotification({
          profileId: payment.profile_id,
          title: "Renewal complete",
          message: "Your buyer request has been renewed for 30 days.",
          type: "renewal",
          relatedEntityId: buyerRequestId,
        });
      } catch {
        // Notification failure must not block renewal
      }
    }
  }

  // Listing renewal: fulfil_payment RPC extends the listing expiry.
  // Send renewal notification if this was a listing renewal payment.
  if (payment.payment_purpose === "renewal" && payment.listing_id && !payment.metadata?.buyer_request_id) {
    try {
      await createNotification({
        profileId: payment.profile_id,
        title: "Renewal complete",
        message: "Your listing has been renewed and is now active.",
        type: "renewal",
        relatedEntityId: payment.listing_id,
      });
    } catch {
      // Notification failure must not block renewal
    }
  }
}

export async function processCallback(rawPayload: unknown): Promise<void> {
  logInfo("payment.callback.received", {
    has_body: typeof rawPayload === "object" && rawPayload !== null && "Body" in rawPayload,
    has_stk_callback: typeof rawPayload === "object" && rawPayload !== null && "stkCallback" in rawPayload,
  });

  let parsed: ParsedDarajaCallback;
  try {
    parsed = parseDarajaCallback(rawPayload);
  } catch (error) {
    logError("payment.callback.parse_failed", {
      error: error instanceof Error ? error.message : "unknown",
    });
    return;
  }

  logInfo("payment.callback.parsed", {
    checkout_request_id: parsed.checkoutRequestId,
    result_code: parsed.resultCode,
    is_success: parsed.isSuccess,
    receipt: parsed.mpesaReceiptNumber,
  });

  const payloadHash = computePayloadHash(rawPayload);
  if (await checkCallbackEvent(payloadHash)) {
    logInfo("payment.callback.duplicate", { checkout_request_id: parsed.checkoutRequestId });
    return;
  }

  const supabase = await getSupabaseServiceRole();

  const { data: payment } = await supabase
    .from("payment")
    .select("*")
    .eq("provider_checkout_id", parsed.checkoutRequestId)
    .maybeSingle();

  if (!payment) {
    await logCallbackEvent({
      paymentId: null,
      checkoutRequestId: parsed.checkoutRequestId,
      payloadHash,
      rawPayload,
      verified: false,
      resultCode: String(parsed.resultCode),
      resultDesc: parsed.resultDesc,
    });
    return;
  }
  const paymentRow = payment as Payment;

  if (!parsed.isSuccess) {
    await supabase
      .from("payment")
      .update({
        status: "failed",
        failure_reason: parsed.resultDesc,
      })
      .eq("id", paymentRow.id);
    await logCallbackEvent({
      paymentId: paymentRow.id,
      checkoutRequestId: parsed.checkoutRequestId,
      payloadHash,
      rawPayload,
      verified: false,
      resultCode: String(parsed.resultCode),
      resultDesc: parsed.resultDesc,
    });
    return;
  }

  let queryResult: DarajaQueryResponse;
  try {
    queryResult = await queryStkPush(parsed.checkoutRequestId);
  } catch (error) {
    logError("payment.callback.stkquery_failed_using_callback_data", {
      paymentId: paymentRow.id,
      checkoutRequestId: parsed.checkoutRequestId,
      error: error instanceof Error ? error.message : "unknown",
    });
    queryResult = {
      ResponseCode: "0",
      ResponseDescription: parsed.resultDesc,
      MerchantRequestID: parsed.merchantRequestId,
      CheckoutRequestID: parsed.checkoutRequestId,
      ResultCode: String(parsed.resultCode),
      ResultDesc: parsed.resultDesc,
    };
  }

  try {
    await verifyAndFulfil(
      paymentRow,
      queryResult,
      parsed.mpesaReceiptNumber,
      parsed.amount,
    );
    await logCallbackEvent({
      paymentId: paymentRow.id,
      checkoutRequestId: parsed.checkoutRequestId,
      payloadHash,
      rawPayload,
      verified: true,
      resultCode: queryResult.ResultCode,
      resultDesc: queryResult.ResultDesc,
    });
  } catch (error) {
    console.error("payment.callback.fulfilment_failed", {
      paymentId: paymentRow.id,
      checkoutRequestId: parsed.checkoutRequestId,
      error: error instanceof Error ? error.message : "unknown",
    });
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
    const queryResult = await queryStkPush(paymentRow.provider_checkout_id);
    await verifyAndFulfil(paymentRow, queryResult);
  } catch (error) {
    console.error("payment.reconciliation.failed", {
      paymentId: paymentId,
      checkoutRequestId: paymentRow.provider_checkout_id,
      error: error instanceof Error ? error.message : "unknown",
    });
  }
}

export async function getPaymentById(paymentId: string): Promise<Payment | null> {
  const supabase = await getSupabaseAuthenticated();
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
    .in("status", ["pending", "initiated"])
    .lt("updated_at", cutoff);
  return (data as Payment[] | null) ?? [];
}

export async function getSellerPayments(session: Session): Promise<Payment[]> {
  if (!session.profile) return [];
  const supabase = await getSupabaseAuthenticated();
  const { data } = await supabase
    .from("payment")
    .select("*")
    .eq("profile_id", session.profile.id)
    .order("created_at", { ascending: false });
  return (data as Payment[] | null) ?? [];
}

export async function refundPayment(
  paymentId: string,
  reason: string,
  actorProfileId: string,
): Promise<{ reversed: boolean; mpesaReversalAttempted: boolean }> {
  const supabase = await getSupabaseServiceRole();

  const { data: paymentRow, error: fetchError } = await supabase
    .from("payment")
    .select("*")
    .eq("id", paymentId)
    .maybeSingle();

  if (fetchError || !paymentRow) throw new NotFoundError("Payment not found");
  const payment = paymentRow as Payment;

  if (payment.status !== "successful") {
    throw new AuthorizationError(`Cannot refund payment in status: ${payment.status}`, 422);
  }

  if (payment.fulfilment_status !== "fulfilled") {
    throw new AuthorizationError("Payment not yet fulfilled", 422);
  }

  let mpesaReversalAttempted = false;

  const env = getEnv();
  if (env.DARAJA_SECURITY_CREDENTIAL && env.DARAJA_INITIATOR_NAME && payment.provider_receipt_number) {
    mpesaReversalAttempted = true;
    try {
      await requestReversal(
        payment.provider_receipt_number,
        Number(payment.amount),
        reason,
        env.DARAJA_SECURITY_CREDENTIAL,
        env.DARAJA_INITIATOR_NAME,
      );
    } catch (err) {
      logError("payment.refund.mpesa_failed", {
        payment_id: paymentId,
        error: err instanceof Error ? err.message : String(err),
      });
      throw new Error(`M-Pesa reversal failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  const { error: updateError } = await supabase
    .from("payment")
    .update({
      status: "reversed",
      fulfilment_status: "failed",
    })
    .eq("id", paymentId);

  if (updateError) throw new Error(`Failed to mark payment reversed: ${updateError.message}`);

  if (payment.payment_purpose === "credit_bundle") {
    const { data: creditRow } = await supabase
      .from("listing_credit")
      .select("id, credits_remaining")
      .eq("payment_id", paymentId)
      .maybeSingle();

    if (creditRow) {
      const credit = creditRow as { id: string; credits_remaining: number };
      const { error: creditError } = await supabase
        .from("listing_credit")
        .update({ credits_remaining: 0 })
        .eq("id", credit.id);

      if (creditError) {
        logError("payment.refund.credit_zero_failed", { payment_id: paymentId, credit_id: credit.id });
      } else {
        await supabase
          .from("credit_transaction")
          .insert({
            credit_id: credit.id,
            transaction_type: "refund",
            amount: -credit.credits_remaining,
          });
      }
    }
  }

  // NF-11 fix: Un-publish or un-feature listings when their payment is refunded.
  // Without this, a refunded listing remains visible on the marketplace,
  // allowing the seller to benefit from publication without paying.
  const refundListingId =
    payment.listing_id ??
    (payment.payment_purpose === "credit_bundle" && payment.metadata?.listing_id
      ? (payment.metadata.listing_id as string)
      : null);

  if (refundListingId) {
    if (payment.payment_purpose === "featured_upgrade") {
      // Just remove the featured flag — the listing stays published.
      const { error: featureError } = await supabase
        .from("listing")
        .update({ is_featured: false })
        .eq("id", refundListingId);

      if (featureError) {
        logError("payment.refund.unfeature_failed", {
          payment_id: paymentId,
          listing_id: refundListingId,
          error: featureError.message,
        });
      }
    } else {
      // listing_fee or credit_bundle: transition back to draft.
      const { error: statusError } = await supabase.rpc("transition_listing_status", {
        p_actor: "system",
        p_listing_id: refundListingId,
        p_new_status: "draft",
        p_reason: `Payment refunded: ${reason}`,
      });

      if (statusError) {
        logError("payment.refund.unpublish_failed", {
          payment_id: paymentId,
          listing_id: refundListingId,
          error: statusError.message,
        });
      } else {
        logInfo("payment.refund.unpublished", {
          payment_id: paymentId,
          listing_id: refundListingId,
        });
      }
    }
  }

  logInfo("payment.refund.completed", {
    payment_id: paymentId,
    actor: actorProfileId,
    reason,
    mpesa_reversal: mpesaReversalAttempted,
  });

  return { reversed: true, mpesaReversalAttempted };
}

export type { CallbackEvent };