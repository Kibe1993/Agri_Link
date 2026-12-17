import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/services/auth.service";
import { getListingById, transitionStatus, evaluatePublicationConditions } from "@/services/listing.service";
import { initiatePayment, calculateFee } from "@/services/payment.service";
import { useCreditForListing, getCredits } from "@/services/credit.service";
import { checkAndConsumeSubscription } from "@/services/subscription.service";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";


const publishSchema = z.object({
  useCredit: z.boolean().default(false),
  useSubscription: z.boolean().default(false),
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

    if (listing.commercial_classification === false) {
      await transitionStatus(session, id, "pending_review", "Community listing published — no payment required");
      return NextResponse.json({
        status: "pending_review",
        message: "Community listing submitted for review. No payment required.",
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

      await transitionStatus(session, id, "awaiting_payment", "Publication requested with credit");
      // eslint-disable-next-line react-hooks/rules-of-hooks
      await useCreditForListing(session, id);

      return NextResponse.json({
        status: "pending_review",
        message: "Listing submitted for review using a credit.",
      });
    }

    if (parsed.data.useSubscription) {
      const consumed = await checkAndConsumeSubscription(session);
      if (consumed) {
        await transitionStatus(session, id, "awaiting_payment", "Publication requested with subscription allowance");

        return NextResponse.json({
          status: "pending_review",
          message: "Listing submitted for review using a subscription allowance.",
        });
      }

      return NextResponse.json(
        { error: "No active subscription with remaining listings available." },
        { status: 402 },
      );
    }

    await transitionStatus(session, id, "awaiting_payment", "Publication requested");

    const fee = await calculateFee("listing_fee");
    const result = await initiatePayment(session, { listing_id: id });

    return NextResponse.json({
      status: "pending",
      paymentId: result.paymentId,
      fee,
      customerMessage: result.customerMessage,
    });
  } catch (error) {
    const status = getErrorStatusCode(error);
    const message = safeErrorMessage(error, "Failed to publish listing");
    return NextResponse.json({ error: message }, { status });
  }
}