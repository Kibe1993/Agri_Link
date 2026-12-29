import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { updateListing, getListingById, getListingImages, deleteListing } from "@/services/listing.service";
import { getVisibleListingById, fetchSellerPhoneNumber } from "@/services/search.service";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { updateListingSchema } from "@/schemas/listing.schema";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";
import { AuthorizationError } from "@/types/auth.types";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const session = await getSession().catch(() => null);

  // Owner preview: a signed-in seller viewing their own listing (any status)
  // gets the full detail including their phone number. If the listing is not
  // theirs (AuthorizationError) or does not exist (NotFoundError), fall through
  // to the public path so a logged-in non-owner still sees active listings.
  if (session?.profile) {
    try {
      const listing = await getListingById(session, id);
      const images = await getListingImages(id);
      const supabase = await getSupabaseAuthenticated();

      const { data: category } = listing.category_id
        ? await supabase
            .from("category")
            .select("id, name, slug")
            .eq("id", listing.category_id)
            .maybeSingle()
        : { data: null };

      const { data: location } = listing.location_id
        ? await supabase
            .from("county")
            .select("id, name")
            .eq("id", listing.location_id)
            .maybeSingle()
        : { data: null };

      const { data: seller } = await supabase
        .from("profile")
        .select("id, full_name, profile_image_url, account_type")
        .eq("id", listing.seller_profile_id)
        .maybeSingle();

      // Fetch phone number with fallback (phone → whatsapp → alternative)
      // using service-role client to bypass RLS.
      const sellerPhone = await fetchSellerPhoneNumber(listing.seller_profile_id);

      const enrichedListing = {
        ...listing,
        listing_image: images.map((img) => ({
          id: img.id,
          image_url: img.image_url,
          thumbnail_url: img.thumbnail_url,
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
              phone_number: sellerPhone,
            }
          : null,
      };

      return NextResponse.json({ listing: enrichedListing }, { status: 200 });
    } catch (error) {
      // Only fall through to the public path for ownership/not-found errors.
      // Any other error (e.g. 500) should surface immediately.
      if (!(error instanceof AuthorizationError)) {
        const status = getErrorStatusCode(error);
        const message = safeErrorMessage(error, "Failed to fetch listing");
        return NextResponse.json({ error: message }, { status });
      }
    }
  }

  // Public path: active + approved listings only, read via the anon RLS client.
  // Seller phone_number is intentionally excluded (profile_public view) — a
  // signed-out mobile user browsing the feed can now open a listing card
  // without receiving a 401. Contact details require signing in.
  try {
    const publicListing = await getVisibleListingById(id);
    if (!publicListing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    // For logged-in users, fetch the seller's phone number with fallback
    // (phone → whatsapp → alternative) via service-role client. The
    // profile_public view excludes PII, so we fetch separately.
    if (session?.profile && publicListing.seller) {
      const sellerPhone = await fetchSellerPhoneNumber(publicListing.seller.id);
      publicListing.seller.phone_number = sellerPhone;
    }

    return NextResponse.json({ listing: publicListing }, { status: 200 });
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