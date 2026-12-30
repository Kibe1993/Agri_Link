import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import type { Favorite, ContactEvent } from "@/types/buyer-request.types";
import type { ListingSummary } from "@/types/search.types";
import type { Database } from "@/types/database.types";
import type { Session } from "@/types/auth.types";
import { AuthorizationError } from "@/types/auth.types";
import { recordEvent } from "@/services/behavioural.service";

type FavoriteInsert = Database["public"]["Tables"]["favorite"]["Insert"];
type ContactEventInsert = Database["public"]["Tables"]["contact_event"]["Insert"];
type ListingViewInsert = Database["public"]["Tables"]["listing_view"]["Insert"];

export async function addFavorite(session: Session, listingId: string): Promise<Favorite> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseAuthenticated();

  const insertValue: FavoriteInsert = {
    profile_id: session.profile.id,
    listing_id: listingId,
  };

  const { data, error } = await supabase
    .from("favorite")
    .upsert(insertValue, { onConflict: "profile_id,listing_id" })
    .select("*")
    .single();

  if (error || !data) throw new Error(`Failed to add favorite: ${error?.message ?? "unknown"}`);

  void recordEvent({
    buyerProfileId: session.profile.id,
    eventType: "listing_saved",
    eventContext: { listing_id: listingId },
    isExplicit: true,
  });

  return data as Favorite;
}

export async function removeFavorite(session: Session, listingId: string): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseAuthenticated();

  const { error } = await supabase
    .from("favorite")
    .delete()
    .eq("profile_id", session.profile.id)
    .eq("listing_id", listingId);

  if (error) throw new Error(`Failed to remove favorite: ${error.message}`);
}

export async function getFavorites(session: Session): Promise<Favorite[]> {
  if (!session.profile) return [];
  const supabase = await getSupabaseAuthenticated();
  const { data } = await supabase
    .from("favorite")
    .select("*")
    .eq("profile_id", session.profile.id)
    .order("created_at", { ascending: false });
  return (data as Favorite[] | null) ?? [];
}

export async function isFavorited(session: Session, listingId: string): Promise<boolean> {
  if (!session.profile) return false;
  const supabase = await getSupabaseAuthenticated();
  const { data } = await supabase
    .from("favorite")
    .select("id")
    .eq("profile_id", session.profile.id)
    .eq("listing_id", listingId)
    .maybeSingle();
  return !!data;
}

export async function getFavoritedListingIds(session: Session): Promise<Set<string>> {
  if (!session.profile) return new Set();
  const supabase = await getSupabaseAuthenticated();
  const { data } = await supabase
    .from("favorite")
    .select("listing_id")
    .eq("profile_id", session.profile.id);
  if (!data) return new Set();
  const ids = new Set<string>();
  for (const row of data as Array<{ listing_id: string }>) {
    ids.add(row.listing_id);
  }
  return ids;
}

export async function recordContactEvent(input: {
  listingId: string;
  contactMethod: "telephone" | "whatsapp";
  visitorKey: string;
  buyerProfileId?: string | null;
}): Promise<void> {
  const supabase = await getSupabaseServiceRole();

  const insertValue: ContactEventInsert = {
    listing_id: input.listingId,
    buyer_profile_id: input.buyerProfileId ?? null,
    contact_method: input.contactMethod,
    visitor_identifier: input.visitorKey,
    visitor_key: input.visitorKey,
  };

  const { error } = await supabase.from("contact_event").insert(insertValue);
  if (error) {
    if (error.code === "23505") return;
    throw new Error(`Failed to record contact event: ${error.message}`);
  }

  if (input.buyerProfileId) {
    void recordEvent({
      buyerProfileId: input.buyerProfileId,
      eventType: "seller_contacted",
      eventContext: { listing_id: input.listingId, contact_method: input.contactMethod },
      isExplicit: false,
    });
  }
}

export async function recordListingView(
  listingId: string,
  visitorIdentifier: string,
  viewerProfileId?: string,
): Promise<void> {
  const supabase = await getSupabaseServiceRole();

  const { data: existing } = await supabase
    .from("listing_view")
    .select("id")
    .eq("listing_id", listingId)
    .eq("visitor_identifier", visitorIdentifier)
    .gt("created_at", new Date(Date.now() - 60 * 60 * 1000).toISOString())
    .maybeSingle();

  if (existing) return;

  const insertValue: ListingViewInsert = {
    listing_id: listingId,
    viewer_profile_id: viewerProfileId ?? null,
    visitor_identifier: visitorIdentifier,
  };

  const { error } = await supabase.from("listing_view").insert(insertValue);
  if (error) return;

  await supabase.rpc("increment_listing_views", { p_listing_id: listingId });

  if (viewerProfileId) {
    void recordEvent({
      buyerProfileId: viewerProfileId,
      eventType: "listing_viewed",
      eventContext: { listing_id: listingId },
      isExplicit: false,
    });
  }
}

export async function getContactEvents(session: Session, listingId: string): Promise<ContactEvent[]> {
  if (!session.profile) return [];
  const supabase = await getSupabaseAuthenticated();

  const { data: listing } = await supabase
    .from("listing")
    .select("seller_profile_id")
    .eq("id", listingId)
    .maybeSingle();

  if (!listing || (listing as { seller_profile_id: string }).seller_profile_id !== session.profile.id) {
    throw new AuthorizationError("You do not own this listing", 403);
  }

  const { data } = await supabase
    .from("contact_event")
    .select("*")
    .eq("listing_id", listingId)
    .order("created_at", { ascending: false });

  return (data as ContactEvent[] | null) ?? [];
}
export async function getSavedListings(session: Session): Promise<ListingSummary[]> {
  if (!session.profile) return [];
  const supabase = await getSupabaseAuthenticated();

  const { data } = await supabase
    .from("favorite")
    .select(
      `
        listing:listing_id (
          id,
          slug,
          title,
          price,
          price_unit,
          price_type,
          custom_category,
          condition,
          is_featured,
          created_at,
          deleted_at,
          category:category_id ( id, name, slug ),
          seller:seller_profile_id ( id, account_type ),
          location:location_id ( name ),
          entity_media!left ( public_url, is_primary, display_order )
        )
      `,
    )
    .eq("profile_id", session.profile.id)
    .order("created_at", { ascending: false });

  if (!data) return [];

  const results: ListingSummary[] = [];
  for (const row of data as unknown[]) {
    const r = row as Record<string, unknown>;
    const listing = r.listing as Record<string, unknown> | null;
    if (!listing) continue;
    if (listing.deleted_at != null) continue;
    const category = listing.category as { id: string; name: string; slug: string } | null;
    const seller = listing.seller as { id: string; account_type: string } | null;
    const location = listing.location as { name: string } | null;
    const media =
      (listing.entity_media as Array<{ public_url: string | null; is_primary: boolean; display_order: number }>) ?? [];
    const primaryMedia = media.find((m) => m.is_primary) ?? media[0];

    results.push({
      id: listing.id as string,
      slug: listing.slug as string,
      title: listing.title as string,
      price: listing.price !== null && listing.price !== undefined ? Number(listing.price) : null,
      price_unit: listing.price_unit as string | null,
      price_type: (listing.price_type as "fixed" | "quote") ?? "fixed",
      custom_category: (listing.custom_category as string | null) ?? null,
      display_category_name: (listing.custom_category as string | null) ?? category?.name ?? "",
      category_id: category?.id ?? null,
      category_name: category?.name ?? null,
      category_slug: category?.slug ?? null,
      county_name: location?.name ?? null,
      locality: null,
      seller_type: seller?.account_type ?? "individual",
      seller_profile_id: seller?.id ?? "",
      is_featured: listing.is_featured as boolean,
      primary_image_url: primaryMedia?.public_url ?? null,
      condition: listing.condition as string,
      created_at: listing.created_at as string,
      description: (listing.description as string | null) ?? null,
      seller_name: null,
      seller_avatar_url: null,
      comment_count: 0,
      favorite_count: 0,
      dislike_count: 0,
    });
  }
  return results;
}

export type ContactedSeller = {
  listing_id: string;
  listing_slug: string;
  listing_title: string;
  contact_method: "telephone" | "whatsapp";
  created_at: string;
};

export async function getContactedSellers(session: Session): Promise<ContactedSeller[]> {
  if (!session.profile) return [];
  const supabase = await getSupabaseAuthenticated();

  const { data } = await supabase
    .from("contact_event")
    .select(
      `
        listing_id,
        contact_method,
        created_at,
        listing:listing_id ( slug, title )
      `,
    )
    .eq("buyer_profile_id", session.profile.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (!data) return [];

  return (data as unknown[]).map((row) => {
    const r = row as Record<string, unknown>;
    const listing = r.listing as { slug: string; title: string } | null;
    return {
      listing_id: r.listing_id as string,
      listing_slug: listing?.slug ?? "",
      listing_title: listing?.title ?? "Listing removed",
      contact_method: r.contact_method as "telephone" | "whatsapp",
      created_at: r.created_at as string,
    };
  });
}