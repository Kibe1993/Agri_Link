import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { createDraft, enrichCreatedListing } from "@/services/listing.service";
import { createListingSchema } from "@listing-shared/index";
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
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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

  console.info("[api/listings] received body:", JSON.stringify(body, null, 2));

  const parsed = createListingSchema.safeParse(body);
  if (!parsed.success) {
    console.error("[api/listings] validation failed:", JSON.stringify(parsed.error.issues, null, 2));
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    const {
      activity,
      title,
      category_id,
      custom_category,
      description,
      locality: _locality,
      images: _images,
      ...rest
    } = parsed.data;

    // Map canonical payload → CreateDraftInput shape.
    // locality and images are handled separately (not in createDraftSchema).
    const listing = await createDraft(session, {
      activity,
      title,
      category_id,
      custom_category,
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

    const enriched = await enrichCreatedListing(
      session,
      listing,
      activity,
      title,
      description,
      category_id,
    );

    return NextResponse.json(enriched, { status: 201 });
  } catch (error) {
    console.error("[api/listings] createDraft threw:", error instanceof Error ? error.message : error);
    if (error instanceof Error && "statusCode" in error) {
      console.error("[api/listings] error statusCode:", (error as { statusCode: number }).statusCode);
    }
    // For 422 validation errors, pass the actual error message through (not sanitized)
    if (error instanceof Error && "statusCode" in error && (error as { statusCode: number }).statusCode === 422) {
      return NextResponse.json({ error: error.message }, { status: 422 });
    }
    const message = safeErrorMessage(error, "Failed to create listing");
    const status = getErrorStatusCode(error, 500);
    return NextResponse.json({ error: message }, { status });
  }
}