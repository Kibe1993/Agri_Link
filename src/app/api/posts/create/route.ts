import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { createDraft } from "@/services/listing.service";
import { classifyListing, persistClassification } from "@/services/commercial-classification.service";

import { getTokenRate } from "@/services/pricing-bracket.service";
import { getCredits } from "@/services/credit.service";
import { getActiveSubscription } from "@/services/subscription.service";
import { createNotification } from "@/services/notification.service";
import { createPostSchema } from "@/schemas/create-post.schema";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { hasPermission } from "@/lib/permissions";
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

  const isAdmin = hasPermission(session, "admin:credits:bypass");

  if (session.profile && !isAdmin && !session.profile.profile_completed) {
    return NextResponse.json(
      { error: "Profile completion is required before creating listings", code: "ONBOARDING_PROFILE_INCOMPLETE" },
      { status: 403 },
    );
  }

  if (session.profile && !isAdmin && !session.profile.first_listing_onboarding_completed) {
    return NextResponse.json(
      { error: "Marketplace participation onboarding is required before creating listings", code: "ONBOARDING_LISTING_INCOMPLETE" },
      { status: 403 },
    );
  }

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
    const { activity, title, category_id, custom_category, description, ...rest } = parsed.data;

    const classification = await classifyListing(category_id ?? "", activity, { title, description: description ?? undefined });

    const listing = await createDraft(session, {
      title,
      category_id,
      custom_category,
      posting_activity: activity,
      description: description ?? undefined,
      price: rest.price_type === "quote" ? null : rest.price,
      price_type: rest.price_type,
      price_unit: rest.price_unit ?? undefined,
      quantity_available: rest.quantity_available ?? undefined,
      quantity_unit: rest.quantity_unit ?? undefined,
      condition: rest.condition,
      location_id: rest.location_id ?? undefined,
      attributes: rest.attributes ?? {},
      contact_preferences: rest.contact_preferences,
    });

    await persistClassification(listing.id, classification, activity);

    // Notify the user that their listing was submitted successfully.
    // createDraft above already throws if session.profile is null, so it's safe here.
    if (session.profile) {
      try {
        await createNotification({
          profileId: session.profile.id,
          title: "Listing submitted",
          message: `Your listing "${title}" has been submitted and is pending publication.`,
          type: "listing_submitted",
          relatedEntityId: listing.id,
        });
      } catch {
        // Notification failure must not block listing creation
      }
    }

    let pricingPreview: { tokenRate: number; currency: string; bracket: unknown } | null = null;
    let paymentRequired = false;

    if (classification.isCommercial && classification.bracket) {
      const rate = await getTokenRate(classification.bracket.id, activity);
      pricingPreview = { tokenRate: rate.tokenRate, currency: rate.currency, bracket: rate.bracket };
      paymentRequired = rate.tokenRate > 0;
    }

    const credits = await getCredits(session);
    const activeSubscription = session.profile ? await getActiveSubscription(session.profile.id).catch(() => null) : null;
    const subscriptionActive = activeSubscription !== null;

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
    // DIAGNOSTIC: log the raw error before it's mapped to a generic message
    console.error("[posts/create] RAW ERROR:", error);
    if (error instanceof Error) {
      console.error("[posts/create] error.message:", error.message);
      console.error("[posts/create] error.name:", error.name);
      if ("statusCode" in error) {
        console.error("[posts/create] error.statusCode:", (error as { statusCode: number }).statusCode);
      }
      console.error("[posts/create] error.stack:", error.stack);
    }
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to create post");
    console.error("[posts/create] mapped status:", status, "| mapped message:", message);
    return NextResponse.json({ error: message }, { status });
  }
}