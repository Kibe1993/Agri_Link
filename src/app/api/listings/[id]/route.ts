import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { updateListing, getListingById, getListingImages, deleteListing } from "@/services/listing.service";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { updateListingSchema } from "@/schemas/listing.schema";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const listing = await getListingById(session, id);

    // Fetch images from entity_media (listing_image table is unused — see migration 181)
    const images = await getListingImages(id);

    // Enrich with category, location, and seller profile via joins
    const supabase = await getSupabaseAuthenticated();

    const { data: category } = await supabase
      .from("category")
      .select("id, name, slug")
      .eq("id", listing.category_id)
      .maybeSingle();

    const { data: location } = listing.location_id
      ? await supabase
          .from("county")
          .select("id, name")
          .eq("id", listing.location_id)
          .maybeSingle()
      : { data: null };

    const { data: seller } = await supabase
      .from("profile")
      .select("id, full_name, profile_image_url, account_type, phone_number")
      .eq("id", listing.seller_profile_id)
      .maybeSingle();

    const enrichedListing = {
      ...listing,
      listing_image: images.map((img) => ({
        id: img.id,
        image_url: img.image_url,
        is_primary: img.is_primary,
        display_order: img.display_order,
      })),
      category: (category as { id: string; name: string; slug: string } | null) ?? null,
      location: (location as { id: string; name: string } | null) ?? null,
      geo_entity: null,
      seller: seller
        ? {
            id: (seller as { id: string }).id,
            full_name: (seller as { full_name: string | null }).full_name,
            profile_image_url: (seller as { profile_image_url: string | null }).profile_image_url,
            account_type: (seller as { account_type: string }).account_type,
            phone_number: (seller as { phone_number?: string | null }).phone_number ?? null,
          }
        : null,
    };

    return NextResponse.json({ listing: enrichedListing }, { status: 200 });
  } catch (error) {
    const status = getErrorStatusCode(error);
    const message = safeErrorMessage(error, "Failed to fetch listing");
    return NextResponse.json({ error: message }, { status });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rateLimited = await enforceRateLimit(request, RATE_LIMIT_CONFIGS.LISTING_CREATE.endpoint, RATE_LIMIT_CONFIGS.LISTING_CREATE.config);
  if (rateLimited) return rateLimited;

  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = updateListingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    const listing = await updateListing(session, id, parsed.data);
    return NextResponse.json({ listing }, { status: 200 });
  } catch (error) {
    const status = getErrorStatusCode(error);
    const message = safeErrorMessage(error, "Failed to update listing");
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    await deleteListing(session, id);
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    const status = getErrorStatusCode(error);
    const message = safeErrorMessage(error, "Failed to delete listing");
    return NextResponse.json({ error: message }, { status });
  }
}