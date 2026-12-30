import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/services/saved-seller.service", () => ({
  getSavedSellers: vi.fn(),
}));

vi.mock("@/services/favorite.service", () => ({
  getSavedListings: vi.fn(),
}));

import { getSavedSellers } from "@/services/saved-seller.service";
import { getSavedListings } from "@/services/favorite.service";
import { getSavedItems } from "@/services/saved-items.service";
import type { Session } from "@/types/auth.types";
import type { ListingSummary } from "@/types/search.types";

function makeSession(profileId?: string): Session {
  return {
    clerkUserId: "user-1",
    profile: profileId ? { id: profileId, account_type: "individual" } : null,
  } as unknown as Session;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("getSavedItems — empty session", () => {
  it("returns empty listings and sellers when no profile", async () => {
    const session = makeSession(undefined);

    const result = await getSavedItems(session);

    expect(result.listings).toEqual([]);
    expect(result.sellers).toEqual([]);
  });
});

describe("getSavedItems — mapping", () => {
  it("maps ListingSummary to SavedListing shape", async () => {
    const session = makeSession("profile-1");

    const listings: ListingSummary[] = [
      {
        id: "listing-1",
        slug: "organic-maize",
        title: "Organic Maize",
        price: 1500,
        price_unit: "bag",
        price_type: "fixed",
        custom_category: null,
        display_category_name: "Grains",
        category_id: "cat-1",
        category_name: "Grains",
        category_slug: "grains",
        county_name: "Nakuru",
        locality: null,
        seller_type: "individual",
        seller_profile_id: "seller-1",
        is_featured: true,
        primary_image_url: "https://example.com/img.jpg",
        condition: "new",
        created_at: "2024-01-01T00:00:00Z",
        description: null,
        seller_name: null,
        seller_avatar_url: null,
        comment_count: 0,
        favorite_count: 0,
        dislike_count: 0,
      },
    ];

    vi.mocked(getSavedListings).mockResolvedValue(listings);
    vi.mocked(getSavedSellers).mockResolvedValue([]);

    const result = await getSavedItems(session);

    expect(result.listings).toHaveLength(1);
    expect(result.listings[0]?.id).toBe("listing-1");
    expect(result.listings[0]?.listing_id).toBe("listing-1");
    expect(result.listings[0]?.listing?.title).toBe("Organic Maize");
    expect(result.listings[0]?.listing?.slug).toBe("organic-maize");
    expect(result.listings[0]?.listing?.price).toBe(1500);
    expect(result.listings[0]?.listing?.currency).toBe("bag");
    expect(result.listings[0]?.listing?.profile_image_url).toBe("https://example.com/img.jpg");
  });

  it("maps price_unit to currency with KES fallback", async () => {
    const session = makeSession("profile-1");

    const listings: ListingSummary[] = [
      {
        id: "listing-1",
        slug: "item",
        title: "Item",
        price: 500,
        price_unit: null,
        price_type: "fixed",
        custom_category: null,
        display_category_name: "Cat",
        category_id: "cat-1",
        category_name: "Cat",
        category_slug: "cat",
        county_name: null,
        locality: null,
        seller_type: "individual",
        seller_profile_id: "seller-1",
        is_featured: false,
        primary_image_url: null,
        condition: "new",
        created_at: "2024-01-01T00:00:00Z",
        description: null,
        seller_name: null,
        seller_avatar_url: null,
        comment_count: 0,
        favorite_count: 0,
        dislike_count: 0,
      },
    ];

    vi.mocked(getSavedListings).mockResolvedValue(listings);
    vi.mocked(getSavedSellers).mockResolvedValue([]);

    const result = await getSavedItems(session);

    expect(result.listings[0]?.listing?.currency).toBe("KES");
  });

  it("returns both listings and sellers", async () => {
    const session = makeSession("profile-1");

    vi.mocked(getSavedListings).mockResolvedValue([]);
    vi.mocked(getSavedSellers).mockResolvedValue([
      { id: "saved-seller-1", seller_profile_id: "seller-1", created_at: "2024-01-01T00:00:00Z" },
    ] as unknown as Awaited<ReturnType<typeof getSavedSellers>>);

    const result = await getSavedItems(session);

    expect(result.sellers).toHaveLength(1);
    expect(result.listings).toEqual([]);
  });
});