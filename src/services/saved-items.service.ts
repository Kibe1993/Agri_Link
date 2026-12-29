import { getSavedSellers } from "@/services/saved-seller.service";
import { getSavedListings } from "@/services/favorite.service";
import type { SavedSeller } from "@/types/unified-profile.types";
import type { Session } from "@/types/auth.types";
import type { ListingSummary } from "@/types/search.types";

type SavedListing = {
  id: string;
  listing_id: string;
  created_at: string;
  listing?: {
    id: string;
    title: string;
    slug: string;
    price: number | null;
    currency: string;
    profile_image_url: string | null;
  };
};

export type UnifiedSavedItems = {
  listings: SavedListing[];
  sellers: SavedSeller[];
};

export async function getSavedItems(session: Session): Promise<UnifiedSavedItems> {
  if (!session.profile) return { listings: [], sellers: [] };

  const [sellers, listings] = await Promise.all([
    getSavedSellers(session),
    getSavedListings(session),
  ]);

  const mappedListings: SavedListing[] = listings.map((l: ListingSummary) => ({
    id: l.id,
    listing_id: l.id,
    created_at: l.created_at,
    listing: {
      id: l.id,
      title: l.title,
      slug: l.slug,
      price: l.price,
      currency: l.price_unit ?? "KES",
      profile_image_url: l.primary_image_url,
    },
  }));

  return {
    listings: mappedListings,
    sellers,
  };
}