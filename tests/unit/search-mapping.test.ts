import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/supabase/public", () => ({
  getSupabasePublic: vi.fn(),
}));

import { getSupabasePublic } from "@/lib/supabase/public";
import { searchListings, SearchError } from "@/services/search.service";

type RpcArgs = Record<string, unknown>;

function mockRpc(result: { data: unknown; error: unknown }) {
  const rpcMock = vi.fn().mockResolvedValue(result);
  vi.mocked(getSupabasePublic).mockResolvedValue({
    rpc: rpcMock,
  } as unknown as Awaited<ReturnType<typeof getSupabasePublic>>);
  return rpcMock;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("searchListings — filter → RPC parameter mapping", () => {
  it("maps all filters to RPC params with correct names", async () => {
    const rpcMock = mockRpc({ data: { results: [], total: 0 }, error: null });

    await searchListings({
      q: "maize",
      category: "cat-uuid",
      subcategory: "sub-uuid",
      county: "county-uuid",
      locality: "Nairobi",
      minPrice: 100,
      maxPrice: 5000,
      sellerType: "business",
      condition: "new",
      sort: "price_low",
      page: 3,
      pageSize: 15,
    });

    expect(rpcMock).toHaveBeenCalledTimes(1);
    const args = rpcMock.mock.calls[0] as [string, RpcArgs];
    expect(args[0]).toBe("search_listings");
    expect(args[1]).toMatchObject({
      p_query: "maize",
      p_category_id: "cat-uuid",
      p_subcategory_id: "sub-uuid",
      p_county: "county-uuid",
      p_locality: "Nairobi",
      p_min_price: 100,
      p_max_price: 5000,
      p_seller_type: "business",
      p_condition: "new",
      p_sort: "price_low",
      p_page: 3,
      p_page_size: 15,
    });
  });

  it("passes undefined for undefined filters", async () => {
    const rpcMock = mockRpc({ data: { results: [], total: 0 }, error: null });

    await searchListings({});

    const args = rpcMock.mock.calls[0] as [string, RpcArgs];
    expect(args[1]).toMatchObject({
      p_query: undefined,
      p_category_id: undefined,
      p_subcategory_id: undefined,
      p_county: undefined,
      p_locality: undefined,
      p_min_price: undefined,
      p_max_price: undefined,
      p_seller_type: undefined,
      p_condition: undefined,
    });
  });

  it("defaults sort to recent", async () => {
    const rpcMock = mockRpc({ data: { results: [], total: 0 }, error: null });

    await searchListings({});

    const args = rpcMock.mock.calls[0] as [string, RpcArgs];
    expect(args[1].p_sort).toBe("recent");
  });

  it("defaults page to 1 and pageSize to 20", async () => {
    const rpcMock = mockRpc({ data: { results: [], total: 0 }, error: null });

    await searchListings({});

    const args = rpcMock.mock.calls[0] as [string, RpcArgs];
    expect(args[1].p_page).toBe(1);
    expect(args[1].p_page_size).toBe(20);
  });
});

describe("searchListings — pagination clamping", () => {
  it("floors page at 1", async () => {
    const rpcMock = mockRpc({ data: { results: [], total: 0 }, error: null });

    await searchListings({ page: -5 });

    const args = rpcMock.mock.calls[0] as [string, RpcArgs];
    expect(args[1].p_page).toBe(1);
  });

  it("clamps pageSize to max 50", async () => {
    const rpcMock = mockRpc({ data: { results: [], total: 0 }, error: null });

    await searchListings({ pageSize: 100 });

    const args = rpcMock.mock.calls[0] as [string, RpcArgs];
    expect(args[1].p_page_size).toBe(50);
  });

  it("floors pageSize at 1", async () => {
    const rpcMock = mockRpc({ data: { results: [], total: 0 }, error: null });

    await searchListings({ pageSize: 0 });

    const args = rpcMock.mock.calls[0] as [string, RpcArgs];
    expect(args[1].p_page_size).toBe(1);
  });
});

describe("searchListings — result mapping", () => {
  it("maps RPC results to ListingSummary with Number(price)", async () => {
    mockRpc({
      data: {
        results: [
          {
            id: "listing-1",
            slug: "organic-maize",
            title: "Organic Maize",
            price: "1500",
            price_unit: "bag",
            condition: "new",
            is_featured: true,
            created_at: "2024-01-01T00:00:00Z",
            category_id: "cat-1",
            category_name: "Grains",
            category_slug: "grains",
            county_name: "Nakuru",
            seller_profile_id: "seller-1",
            seller_type: "individual",
            primary_image_url: "https://example.com/img.jpg",
            relevance_score: 0.95,
          },
        ],
        total: 1,
      },
      error: null,
    });

    const result = await searchListings({});

    expect(result.results).toHaveLength(1);
    expect(result.results[0]?.price).toBe(1500);
    expect(typeof result.results[0]?.price).toBe("number");
    expect(result.results[0]?.title).toBe("Organic Maize");
    expect(result.results[0]?.relevance_score).toBe(0.95);
  });

  it("computes totalPages correctly", async () => {
    mockRpc({ data: { results: [], total: 55 }, error: null });

    const result = await searchListings({ pageSize: 10 });

    expect(result.pagination.totalPages).toBe(6);
  });

  it("handles zero total", async () => {
    mockRpc({ data: { results: [], total: 0 }, error: null });

    const result = await searchListings({});

    expect(result.pagination.totalPages).toBe(0);
    expect(result.results).toEqual([]);
  });
});

describe("searchListings — error handling", () => {
  it("returns empty results on RPC error", async () => {
    mockRpc({ data: null, error: { message: "Database error" } });

    const result = await searchListings({});
    expect(result.results).toEqual([]);
    expect(result.pagination.total).toBe(0);
    expect(result.pagination.totalPages).toBe(0);
  });

  it("returns empty results when data is null", async () => {
    mockRpc({ data: null, error: null });

    const result = await searchListings({});
    expect(result.results).toEqual([]);
    expect(result.pagination.total).toBe(0);
  });

  it("does not throw on error (resilient)", async () => {
    const cause = { message: "DB down" };
    mockRpc({ data: null, error: cause });

    const result = await searchListings({});
    expect(result.results).toEqual([]);
    expect(result.pagination.total).toBe(0);
  });
});