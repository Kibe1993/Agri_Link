import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/supabase/authenticated", () => ({
  getSupabaseAuthenticated: vi.fn(),
}));

vi.mock("@/lib/supabase/service-role", () => ({
  getSupabaseServiceRole: vi.fn(),
}));

vi.mock("@/services/behavioural.service", () => ({
  recordEvent: vi.fn().mockResolvedValue(undefined),
}));

import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { addFavorite, removeFavorite, isFavorited, getFavoritedListingIds, getSavedListings } from "@/services/favorite.service";
import type { Session } from "@/types/auth.types";
import { AuthorizationError } from "@/types/auth.types";

function makeSession(profileId?: string): Session {
  return {
    clerkUserId: "user-1",
    profile: profileId ? { id: profileId, account_type: "individual" } : null,
  } as unknown as Session;
}

function mockSupabase(selectImpl: ReturnType<typeof vi.fn>) {
  vi.mocked(getSupabaseAuthenticated).mockResolvedValue({
    from: vi.fn(() => ({
      select: selectImpl,
      upsert: vi.fn(() => ({
        select: vi.fn().mockResolvedValue({
          data: { id: "fav-1", profile_id: "p-1", listing_id: "l-1" },
          error: null,
        }),
      })),
      delete: vi.fn(() => ({
        eq: vi.fn(() => ({
          eq: vi.fn().mockResolvedValue({ error: null }),
        })),
      })),
    })),
  } as unknown as Awaited<ReturnType<typeof getSupabaseAuthenticated>>);
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("addFavorite — authorization", () => {
  it("throws AuthorizationError when session has no profile", async () => {
    const session = makeSession(undefined);

    await expect(addFavorite(session, "listing-1")).rejects.toThrow(AuthorizationError);
  });
});

describe("removeFavorite — authorization", () => {
  it("throws AuthorizationError when session has no profile", async () => {
    const session = makeSession(undefined);

    await expect(removeFavorite(session, "listing-1")).rejects.toThrow(AuthorizationError);
  });
});

describe("isFavorited", () => {
  it("returns false when session has no profile", async () => {
    const session = makeSession(undefined);

    const result = await isFavorited(session, "listing-1");

    expect(result).toBe(false);
  });

  it("returns true when favorite exists", async () => {
    const session = makeSession("profile-1");
    const selectMock = vi.fn(() => ({
      eq: vi.fn(() => ({
        eq: vi.fn(() => ({
          maybeSingle: vi.fn().mockResolvedValue({ data: { id: "fav-1" } }),
        })),
      })),
    }));
    mockSupabase(selectMock as unknown as ReturnType<typeof vi.fn>);

    const result = await isFavorited(session, "listing-1");

    expect(result).toBe(true);
  });

  it("returns false when favorite does not exist", async () => {
    const session = makeSession("profile-1");
    const selectMock = vi.fn(() => ({
      eq: vi.fn(() => ({
        eq: vi.fn(() => ({
          maybeSingle: vi.fn().mockResolvedValue({ data: null }),
        })),
      })),
    }));
    mockSupabase(selectMock as unknown as ReturnType<typeof vi.fn>);

    const result = await isFavorited(session, "listing-1");

    expect(result).toBe(false);
  });
});

describe("getFavoritedListingIds", () => {
  it("returns empty set when session has no profile", async () => {
    const session = makeSession(undefined);

    const result = await getFavoritedListingIds(session);

    expect(result).toBeInstanceOf(Set);
    expect(result.size).toBe(0);
  });

  it("returns set of favorited listing IDs", async () => {
    const session = makeSession("profile-1");
    const selectMock = vi.fn(() => ({
      eq: vi.fn().mockResolvedValue({
        data: [
          { listing_id: "listing-1" },
          { listing_id: "listing-2" },
          { listing_id: "listing-3" },
        ],
      }),
    }));
    mockSupabase(selectMock as unknown as ReturnType<typeof vi.fn>);

    const result = await getFavoritedListingIds(session);

    expect(result.size).toBe(3);
    expect(result.has("listing-1")).toBe(true);
    expect(result.has("listing-2")).toBe(true);
    expect(result.has("listing-3")).toBe(true);
  });

  it("returns empty set when no favorites", async () => {
    const session = makeSession("profile-1");
    const selectMock = vi.fn(() => ({
      eq: vi.fn().mockResolvedValue({ data: null }),
    }));
    mockSupabase(selectMock as unknown as ReturnType<typeof vi.fn>);

    const result = await getFavoritedListingIds(session);

    expect(result.size).toBe(0);
  });
});

describe("getSavedListings — soft-delete filtering", () => {
  it("returns empty array when session has no profile", async () => {
    const session = makeSession(undefined);

    const result = await getSavedListings(session);

    expect(result).toEqual([]);
  });
});