import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { createDraft } from "@/services/listing.service";
import { classifyListing, persistClassification } from "@/services/commercial-classification.service";

import { getTokenRate } from "@/services/pricing-bracket.service";
import { getCredits } from "@/services/credit.service";
import { checkAndConsumeSubscription } from "@/services/subscription.service";
import { createPostSchema } from "@/schemas/create-post.schema";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

export async function POST(request: NextRequest) {
  const rateLimited = await enforceRateLimit(
    request,
    RATE_LIMIT_CONFIGS.LISTING_CREATE.endpoint,
    RATE_LIMIT_CONFIGS.LISTING_CREATE.config,
  );
  if (rateLimited) return rateLimited;

  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createPostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.issues }, { status: 422 });
  }

  try {
    const { activity, title, category_id, description, ...rest } = parsed.data;

    const classification = await classifyListing(category_id, activity, { title, description: description ?? undefined });

    const listing = await createDraft(session, {
      title,
      category_id,
      description: description ?? undefined,
      price: rest.price,
      price_unit: rest.price_unit ?? undefined,
      quantity_available: rest.quantity_available ?? undefined,
      quantity_unit: rest.quantity_unit ?? undefined,
      condition: rest.condition ?? "new",
      location_id: rest.location_id ?? undefined,
      attributes: {},
      contact_preferences: { telephone: true, whatsapp: true },
    });

    await persistClassification(listing.id, classification);

    let pricingPreview: { tokenRate: number; currency: string; bracket: unknown } | null = null;
    let paymentRequired = false;

    if (classification.isCommercial && classification.bracket) {
      const rate = await getTokenRate(classification.bracket.id, activity);
      pricingPreview = { tokenRate: rate.tokenRate, currency: rate.currency, bracket: rate.bracket };
      paymentRequired = rate.tokenRate > 0;
    }

    const credits = await getCredits(session);
    const subscriptionActive = await checkAndConsumeSubscription(session).catch(() => false);

    return NextResponse.json({
      listing,
      classification,
      pricingPreview,
      paymentRequired,
      paymentOptions: {
        creditsAvailable: credits.totalRemaining,
        subscriptionActive,
      },
    }, { status: 201 });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to create post");
    return NextResponse.json({ error: message }, { status });
  }
}