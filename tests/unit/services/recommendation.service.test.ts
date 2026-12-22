import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/supabase/public", () => ({
  getSupabasePublic: vi.fn(),
}));

vi.mock("@/lib/supabase/service-role", () => ({
  getSupabaseServiceRole: vi.fn(),
}));

vi.mock("@/lib/env", () => ({
  getEnv: vi.fn(() => ({
    RECOMMENDATION_CANDIDATE_LIMIT: 200,
  })),
}));

vi.mock("@/services/recommendation-weight.service", () => ({
  getWeights: vi.fn(),
}));

vi.mock("@/services/behavioural.service", () => ({
  getPersonalizationSignals: vi.fn(),
}));

import { getSupabasePublic } from "@/lib/supabase/public";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { getWeights } from "@/services/recommendation-weight.service";
import { getPersonalizationSignals } from "@/services/behavioural.service";
import { getRecommendations } from "@/services/recommendation.service";
import type { RecommendationCandidate, RecommendationWeights } from "@/types/recommendation.types";

const DB_WEIGHTS: RecommendationWeights = {
  category_match: 30,
  geographic_relevance: 25,
  attribute_compatibility: 20,
  price_compatibility: 10,
  listing_freshness: 10,
  seller_reliability: 5,
};

function makeCandidate(
  id: string,
  signals: RecommendationCandidate["signals"],
): RecommendationCandidate {
  return {
    id,
    slug: `listing-${id}`,
    title: `Listing ${id}`,
    price: 1000,
    price_unit: "bag",
    condition: "new",
    is_featured: false,
    created_at: "2024-01-01T00:00:00Z",
    category_id: "cat-1",
    category_name: "Grains",
    category_slug: "grains",
    seller_profile_id: "seller-1",
    seller_type: "individual",
    primary_image_url: null,
    geo_entity_name: null,
    signals,
  };
}

function mockRpc(results: RecommendationCandidate[], total = results.length) {
  const rpcMock = vi.fn().mockResolvedValue({ data: { results, total }, error: null });
  vi.mocked(getSupabasePublic).mockResolvedValue({
    rpc: rpcMock,
  } as unknown as Awaited<ReturnType<typeof getSupabasePublic>>);
  return rpcMock;
}

function mockServiceRole() {
  const upsertMock = vi.fn().mockResolvedValue({ data: null, error: null });
  vi.mocked(getSupabaseServiceRole).mockResolvedValue({
    from: vi.fn(() => ({
      upsert: upsertMock,
    })),
  } as unknown as Awaited<ReturnType<typeof getSupabaseServiceRole>>);
  return upsertMock;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getWeights).mockResolvedValue(DB_WEIGHTS);
  vi.mocked(getPersonalizationSignals).mockResolvedValue({
    categoryAffinities: [],
    locationAffinities: [],
    negativeListingIds: [],
    savedSearchCategoryIds: [],
  });
  mockServiceRole();
});

describe("getRecommendations — R-6 regression: score-then-sort-then-slice", () => {
  it("scores ALL candidates before slicing (geographic-heavy candidate at end is included)", async () => {
    const geographicHeavy = makeCandidate("geo-heavy", {
      category_match_score: 1.0,
      geographic_distance_km: 1,
      attribute_compat_score: 1.0,
      price_compat_score: 1.0,
      freshness_score: 1.0,
      seller_reliability_score: 1.0,
    });

    const categoryHeavy = makeCandidate("cat-heavy", {
      category_match_score: 1.0,
      geographic_distance_km: null,
      attribute_compat_score: 0,
      price_compat_score: 0,
      freshness_score: 0,
      seller_reliability_score: 0,
    });

    const candidates = [categoryHeavy, geographicHeavy];

    mockRpc(candidates);
    vi.mocked(getWeights).mockResolvedValue(DB_WEIGHTS);

    const result = await getRecommendations({ limit: 1, radiusKm: 10 });

    expect(result.recommendations).toHaveLength(1);
    expect(result.recommendations[0]?.listing.id).toBe("geo-heavy");
  });

  it("does not lose high-scoring candidates beyond the slice boundary", async () => {
    const lowScorers = Array.from({ length: 8 }, (_, i) =>
      makeCandidate(`low-${i}`, {
        category_match_score: 0.1,
        geographic_distance_km: null,
        attribute_compat_score: 0.1,
        price_compat_score: 0.1,
        freshness_score: 0.1,
        seller_reliability_score: 0.1,
      }),
    );

    const topScorer = makeCandidate("top-scorer", {
      category_match_score: 1.0,
      geographic_distance_km: 1,
      attribute_compat_score: 1.0,
      price_compat_score: 1.0,
      freshness_score: 1.0,
      seller_reliability_score: 1.0,
    });

    const candidates = [...lowScorers, topScorer];

    mockRpc(candidates);

    const result = await getRecommendations({ limit: 3 });

    expect(result.recommendations).toHaveLength(3);
    expect(result.recommendations[0]?.listing.id).toBe("top-scorer");
  });

  it("respects offset after sorting", async () => {
    const candidates = [
      makeCandidate("a", {
        category_match_score: 1.0,
        geographic_distance_km: null,
        attribute_compat_score: 0,
        price_compat_score: 0,
        freshness_score: 0,
        seller_reliability_score: 0,
      }),
      makeCandidate("b", {
        category_match_score: 0.8,
        geographic_distance_km: null,
        attribute_compat_score: 0,
        price_compat_score: 0,
        freshness_score: 0,
        seller_reliability_score: 0,
      }),
      makeCandidate("c", {
        category_match_score: 0.5,
        geographic_distance_km: null,
        attribute_compat_score: 0,
        price_compat_score: 0,
        freshness_score: 0,
        seller_reliability_score: 0,
      }),
    ];

    mockRpc(candidates);

    const result = await getRecommendations({ limit: 1, offset: 1 });

    expect(result.recommendations).toHaveLength(1);
    expect(result.recommendations[0]?.listing.id).toBe("b");
  });

  it("uses DB weights (not hardcoded RPC weights) for scoring", async () => {
    const geographicOnly = makeCandidate("geo-only", {
      category_match_score: 0,
      geographic_distance_km: 1,
      attribute_compat_score: 0,
      price_compat_score: 0,
      freshness_score: 0,
      seller_reliability_score: 0,
    });

    const categoryOnly = makeCandidate("cat-only", {
      category_match_score: 1.0,
      geographic_distance_km: null,
      attribute_compat_score: 0,
      price_compat_score: 0,
      freshness_score: 0,
      seller_reliability_score: 0,
    });

    mockRpc([categoryOnly, geographicOnly]);
    vi.mocked(getWeights).mockResolvedValue({
      category_match: 5,
      geographic_relevance: 60,
      attribute_compatibility: 10,
      price_compatibility: 10,
      listing_freshness: 10,
      seller_reliability: 5,
    });

    const result = await getRecommendations({ limit: 1, radiusKm: 10 });

    expect(result.recommendations[0]?.listing.id).toBe("geo-only");
  });
});

describe("getRecommendations — personalization integration", () => {
  it("uses category affinity for cold-start when no categoryId provided", async () => {
    vi.mocked(getPersonalizationSignals).mockResolvedValue({
      categoryAffinities: [{ categoryId: "affinity-cat", weight: 0.9 }],
      locationAffinities: [],
      negativeListingIds: [],
      savedSearchCategoryIds: [],
    });

    const rpcMock = mockRpc([]);

    await getRecommendations({ buyerProfileId: "buyer-1", limit: 5 });

    const args = rpcMock.mock.calls[0] as [string, Record<string, unknown>];
    expect(args[1].p_category_id).toBe("affinity-cat");
  });

  it("excludes dismissed listings from candidates", async () => {
    vi.mocked(getPersonalizationSignals).mockResolvedValue({
      categoryAffinities: [],
      locationAffinities: [],
      negativeListingIds: [],
      savedSearchCategoryIds: [],
    });

    const rpcMock = mockRpc([]);

    await getRecommendations({ buyerProfileId: "buyer-1", limit: 5, excludeListingIds: ["dismissed-1", "dismissed-2"] });

    const args = rpcMock.mock.calls[0] as [string, Record<string, unknown>];
    const excludeIds = args[1].p_exclude_listing_ids as string[];
    expect(excludeIds).toContain("dismissed-1");
    expect(excludeIds).toContain("dismissed-2");
  });

  it("upserts recommendations when buyerProfileId is provided", async () => {
    const upsertMock = mockServiceRole();
    mockRpc([
      makeCandidate("rec-1", {
        category_match_score: 1.0,
        geographic_distance_km: null,
        attribute_compat_score: 0,
        price_compat_score: 0,
        freshness_score: 0,
        seller_reliability_score: 0,
      }),
    ]);

    await getRecommendations({ buyerProfileId: "buyer-1", limit: 5 });

    expect(upsertMock).toHaveBeenCalledTimes(1);
    const upsertArgs = upsertMock.mock.calls[0]?.[0] as Array<Record<string, unknown>>;
    expect(upsertArgs[0]?.buyer_profile_id).toBe("buyer-1");
    expect(upsertArgs[0]?.source).toBe("search_result");
  });
});

describe("getRecommendations — error handling", () => {
  it("throws RecommendationError on RPC error", async () => {
    const rpcMock = vi.fn().mockResolvedValue({ data: null, error: { message: "DB error" } });
    vi.mocked(getSupabasePublic).mockResolvedValue({
      rpc: rpcMock,
    } as unknown as Awaited<ReturnType<typeof getSupabasePublic>>);

    await expect(getRecommendations({ limit: 5 })).rejects.toThrow();
  });
});