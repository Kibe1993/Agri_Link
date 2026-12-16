import { getSavedSellers } from "@/services/saved-seller.service";
import type { SavedSeller } from "@/types/unified-profile.types";
import type { Session } from "@/types/auth.types";

type SavedListing = {
  id: string;
  listing_id: string;
  created_at: string;
  listing?: {
    id: string;
    title: string;
    slug: string;
    price: number;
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

  const [sellers] = await Promise.all([
    getSavedSellers(session),
  ]);

  return {
    listings: [],
    sellers,
  };
}