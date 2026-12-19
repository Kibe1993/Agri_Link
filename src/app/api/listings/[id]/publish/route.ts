import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/services/auth.service";
import { getListingById, evaluatePublicationConditions } from "@/services/listing.service";
import { initiatePayment } from "@/services/payment.service";
import { getListingFee } from "@/services/pricing-bracket.service";
import { getCredits } from "@/services/credit.service";
import { getActiveSubscription } from "@/services/subscription.service";
import { authorisePublication } from "@/services/publication-authorisation.service";
import { hasPermission } from "@/lib/permissions";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";


const publishSchema = z.object({
  useCredit: z.boolean().default(false),
  useSubscription: z.boolean().default(false),
  adminBypass: z.boolean().default(false),
  bypassReason: z.string().min(1).max(500).optional(),
});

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
    const listing = await getListingById(session, id);

    if (listing.status !== "draft" && listing.status !== "awaiting_payment") {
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

    if (parsed.data.useCredit) {
      const credits = await getCredits(session);
      if (credits.totalRemaining < 1) {
        return NextResponse.json(
          { error: "No credits available. Purchase credits or pay the listing fee." },
          { status: 402 },
        );
      }

      await authorisePublication(session, id, "credits");

      console.info("publication.path.consolidated", {
        listing_id: id,
        legacy_path: "consume_credit_and_publish",
        method: "credits",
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

    const result = await initiatePayment(session, { listing_id: id, feeAmount: fee });

    return NextResponse.json({
      status: "pending",
      paymentId: result.paymentId,
      fee,
      customerMessage: result.customerMessage,
    });
  } catch (error) {
    console.error("publication.publish.failed", {
      listing_id: id,
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    const status = getErrorStatusCode(error);
    const message = safeErrorMessage(error, "Failed to publish listing");
    return NextResponse.json({ error: message }, { status });
  }
}