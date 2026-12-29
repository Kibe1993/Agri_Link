import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/services/auth.service";
import { getListingById, evaluatePublicationConditions } from "@/services/listing.service";
import { initiatePayment } from "@/services/payment.service";
import { getListingFee } from "@/services/pricing-bracket.service";
import { getCreditPackages } from "@/services/credit-package.service";
import { getCredits } from "@/services/credit.service";
import { getActiveSubscription } from "@/services/subscription.service";
import { authorisePublication } from "@/services/publication-authorisation.service";
import { hasPermission } from "@/lib/permissions";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";
import { logInfo, logError } from "@/lib/logger";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";


const publishSchema = z.object({
  useCredit: z.boolean().default(false),
  useSubscription: z.boolean().default(false),
  adminBypass: z.boolean().default(false),
  bypassReason: z.string().min(1).max(500).optional(),
  /** Override phone number for M-Pesa STK push (e.g. entered inline). */
  phone_number: z.string().min(10, "Valid phone number required").max(20).optional(),
});

function customerFriendlyError(error: unknown): { message: string; status: number } {
  const raw = error instanceof Error ? error.message : String(error);
  const status = getErrorStatusCode(error);
  let message: string;

  if (/Invalid environment variables/i.test(raw)) {
    message = "Payment service is not configured. Please contact support to complete setup.";
  } else if (/Daraja OAuth failed/i.test(raw)) {
    message = "M-Pesa is temporarily unavailable. Please try again in a few moments.";
  } else if (/Daraja STK Push failed/i.test(raw)) {
    message = "We couldn't reach M-Pesa to start payment. Please try again.";
  } else if (/Phone number required/i.test(raw)) {
    message = "Please add a phone number to your profile to pay via M-Pesa.";
  } else if (/Payment already in progress/i.test(raw)) {
    message = "A payment is already in progress for this listing. Check your phone for the M-Pesa prompt.";
  } else if (/No credits available/i.test(raw)) {
    message = "You have no credits. Purchase credits or pay the listing fee to publish.";
  } else if (/Publication conditions not met/i.test(raw)) {
    message = "This listing can't be published yet. Please complete the required steps first.";
  } else if (/Cannot publish listing in status/i.test(raw)) {
    message = "This listing can't be published from its current state.";
  } else {
    message = "We couldn't publish your listing right now. Please try again or contact support if the problem continues.";
  }

  return { message, status: status || 500 };
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rateLimited = await enforceRateLimit(request, RATE_LIMIT_CONFIGS.LISTING_PUBLISH.endpoint, RATE_LIMIT_CONFIGS.LISTING_PUBLISH.config);
  if (rateLimited) return rateLimited;

  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsed = publishSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    logInfo("publication.request.received", { listing_id: id, use_credit: parsed.data.useCredit, use_subscription: parsed.data.useSubscription, admin_bypass: parsed.data.adminBypass });

    const listing = await getListingById(session, id);
    logInfo("publication.listing.fetched", { listing_id: id, status: listing.status, commercial: listing.commercial_classification });

    if (listing.status !== "draft" && listing.status !== "awaiting_payment") {
      logInfo("publication.rejected.status", { listing_id: id, status: listing.status });
      return NextResponse.json(
        { error: `Cannot publish listing in status "${listing.status}"` },
        { status: 422 },
      );
    }

    if (parsed.data.adminBypass) {
      if (!hasPermission(session, "admin:credits:bypass")) {
        return NextResponse.json(
          { error: "Admin bypass requires admin:credits:bypass permission" },
          { status: 403 },
        );
      }
      if (!parsed.data.bypassReason) {
        return NextResponse.json(
          { error: "Bypass reason required when adminBypass is true" },
          { status: 422 },
        );
      }

      await authorisePublication(session, id, "admin_exemption", {
        bypassReason: parsed.data.bypassReason,
      });

      console.info("publication.path.consolidated", {
        listing_id: id,
        legacy_path: "consume_credit_and_publish_admin_bypass",
        method: "admin_exemption",
      });

      return NextResponse.json({
        status: "active",
        message: "Listing published with admin exemption. Audit record created.",
      });
    }

    if (listing.commercial_classification !== true) {
      await authorisePublication(session, id, "free_entitlement");

      console.info("publication.path.consolidated", {
        listing_id: id,
        legacy_path: "transitionStatus_active_community",
        method: "free_entitlement",
      });

      return NextResponse.json({
        status: "active",
        message: "Community listing published. No payment required.",
      });
    }

    const checks = await evaluatePublicationConditions(listing, session);
    const blockingReasons = checks.reasons.filter((r) => r !== "Listing fee has not been paid");
    if (blockingReasons.length > 0) {
      return NextResponse.json(
        { error: "Publication conditions not met", reasons: blockingReasons },
        { status: 422 },
      );
    }

    const credits = await getCredits(session);
    if (credits.totalRemaining >= 1) {
      await authorisePublication(session, id, "credits");

      console.info("publication.path.consolidated", {
        listing_id: id,
        legacy_path: "consume_credit_and_publish",
        method: "credits",
        credits_before: credits.totalRemaining,
      });

      return NextResponse.json({
        status: "active",
        message: "Listing published using a credit.",
      });
    }

    if (parsed.data.useSubscription) {
      if (!session.profile) {
        return NextResponse.json({ error: "Profile required" }, { status: 400 });
      }
      const subscription = await getActiveSubscription(session.profile.id);
      if (!subscription || subscription.remaining_listings <= 0) {
        return NextResponse.json(
          { error: "No active subscription with remaining listings available." },
          { status: 402 },
        );
      }

      await authorisePublication(session, id, "credits", {
        subscriptionId: subscription.id,
      });

      console.info("publication.path.consolidated", {
        listing_id: id,
        legacy_path: "consume_subscription_and_publish",
        method: "credits",
      });

      return NextResponse.json({
        status: "active",
        message: "Listing published using a subscription allowance.",
      });
    }

    const fee = await getListingFee(listing);
    logInfo("publication.fee.resolved", { listing_id: id, fee });

    if (fee === 0) {
      await authorisePublication(session, id, "free_entitlement");

      console.info("publication.path.consolidated", {
        listing_id: id,
        legacy_path: "commercial_zero_fee_free_publish",
        method: "free_entitlement",
        fee,
      });

      return NextResponse.json({
        status: "active",
        message: "Commercial listing published. Fee is zero — no payment required.",
      });
    }

    logInfo("publication.payment.initiating", { listing_id: id, fee });

    // Check for an existing pending/initiated payment for this listing.
    // If found, resume polling it instead of creating a new one. This
    // prevents "Payment already in progress" errors when the user clicks
    // Publish again while the first STK push is still pending.
    const supabase = await getSupabaseAuthenticated();
    const { data: existingPayment } = await supabase
      .from("payment")
      .select("id, status, amount, created_at")
      .eq("listing_id", id)
      .in("status", ["initiated", "pending"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingPayment) {
      const ep = existingPayment as { id: string; status: string; amount: number; created_at: string };
      logInfo("publication.payment.resuming", { listing_id: id, payment_id: ep.id, status: ep.status });
      return NextResponse.json({
        status: "pending",
        paymentId: ep.id,
        fee: ep.amount,
        customerMessage: "Check your phone to complete the M-Pesa payment.",
      });
    }

    const bracketId = listing.commercial_bracket_id;
    if (!bracketId) {
      return NextResponse.json(
        { error: "Cannot determine pricing bracket for this listing. Please contact support." },
        { status: 422 },
      );
    }

    const packages = await getCreditPackages(bracketId);
    if (packages.length === 0) {
      return NextResponse.json(
        { error: "No credit packages available for your pricing bracket. Please contact support." },
        { status: 422 },
      );
    }

    const creditPackage = packages[0];
    if (!creditPackage) {
      return NextResponse.json(
        { error: "No credit packages available for your pricing bracket. Please contact support." },
        { status: 422 },
      );
    }
    logInfo("publication.credit_purchase.initiating", {
      listing_id: id,
      bracket_id: bracketId,
      package_id: creditPackage.id,
      credits: creditPackage.credits,
      price: creditPackage.price,
    });

    const result = await initiatePayment(session, {
      credit_package_id: creditPackage.id,
      publish_listing_id: id,
      phone_number: parsed.data.phone_number,
    });
    logInfo("publication.credit_purchase.initiated", {
      listing_id: id,
      payment_id: result.paymentId,
      package_id: creditPackage.id,
    });

    return NextResponse.json({
      status: "pending",
      paymentId: result.paymentId,
      fee: creditPackage.price,
      customerMessage: result.customerMessage,
    });
  } catch (error) {
    logError("publication.publish.failed", {
      listing_id: id,
      error: error instanceof Error ? error.message : String(error),
    });
    const { message, status } = customerFriendlyError(error);
    return NextResponse.json({ error: message }, { status });
  }
}