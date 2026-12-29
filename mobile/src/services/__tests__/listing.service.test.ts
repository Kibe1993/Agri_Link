jest.mock("@/lib/api/api-client", () => ({
  apiGet: jest.fn(),
  apiPost: jest.fn(),
  apiPatch: jest.fn(),
  apiDelete: jest.fn(),
  ok: jest.fn(<T>(data: T) => ({ ok: true, data, error: null })),
  fail: jest.fn(<T>(error: unknown) => ({ ok: false, data: null, error })),
  normaliseError: jest.fn(),
  getIdempotencyKey: jest.fn(() => "test-key"),
  getApiClient: jest.fn(),
}));

import { apiGet, fail } from "@/lib/api/api-client";
import type { ApiResult } from "@/lib/api/types";
import {
  getUserListings,
  unwrapMyListingsResult,
} from "@/services/listing.service";
import type { MyListingSummary } from "@/types/listing.types";

const mockApiGet = apiGet as jest.MockedFunction<typeof apiGet>;

const sampleListing: MyListingSummary = {
  id: "listing-1",
  title: "Maize 90kg",
  slug: "maize-90kg",
  price: 3500,
  currency: "KES",
  status: "active",
  publication_state: "published",
  payment_state: "paid",
  entitlement_state: "active",
  verification_state: "verified",
  moderation_status: "approved",
  commercial_classification: "produce",
  commercial_bracket_id: "bracket-1",
  created_at: "2026-12-28T09:00:00.000Z",
  updated_at: "2026-12-28T09:00:00.000Z",
};

describe("listing.service — getUserListings", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("unwraps a bare-array 200 response as MyListingSummary[]", async () => {
    mockApiGet.mockResolvedValue({
      ok: true,
      data: [sampleListing],
      error: null,
    });

    const result = await getUserListings();

    expect(result.ok).toBe(true);
    expect(Array.isArray(result.data)).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data?.[0]?.id).toBe("listing-1");
  });

  it("treats an empty array as a valid successful result", async () => {
    mockApiGet.mockResolvedValue({ ok: true, data: [], error: null });

    const result = await getUserListings();

    expect(result.ok).toBe(true);
    expect(Array.isArray(result.data)).toBe(true);
    expect(result.data).toHaveLength(0);
  });

  it("preserves 401 status code and http.401 code end-to-end", async () => {
    mockApiGet.mockResolvedValue(
      fail<MyListingSummary[]>({
        code: "http.401",
        message: "Unauthorized",
        statusCode: 401,
      }),
    );

    const result = await getUserListings();

    expect(result.ok).toBe(false);
    expect(result.data).toBeNull();
    expect(result.error?.statusCode).toBe(401);
    expect(result.error?.code).toBe("http.401");
  });

  it("rejects an invalid publication_state with a 422 validation error", async () => {
    // Cast to bypass the type guard — simulating a runtime bad input
    const result = await getUserListings({
      publication_state: "bogus" as never,
    });

    expect(result.ok).toBe(false);
    expect(result.error?.statusCode).toBe(422);
    expect(result.error?.code).toBe("validation.failed");
    expect(mockApiGet).not.toHaveBeenCalled();
  });

  it("forwards valid filter params to the API", async () => {
    mockApiGet.mockResolvedValue({ ok: true, data: [], error: null });

    await getUserListings({ publication_state: "draft" });

    expect(mockApiGet).toHaveBeenCalledTimes(1);
    const [, params] = mockApiGet.mock.calls[0];
    expect(params).toEqual({ publication_state: "draft" });
  });

  it("defaults to no filter when called with no args", async () => {
    mockApiGet.mockResolvedValue({ ok: true, data: [], error: null });

    await getUserListings();

    expect(mockApiGet).toHaveBeenCalledTimes(1);
    const [, params] = mockApiGet.mock.calls[0];
    expect(params).toEqual({});
  });
});

describe("listing.service — unwrapMyListingsResult", () => {
  it("returns the array on a successful non-empty result", () => {
    const result: ApiResult<MyListingSummary[]> = {
      ok: true,
      data: [sampleListing],
      error: null,
    };

    expect(unwrapMyListingsResult(result)).toEqual([sampleListing]);
  });

  it("returns an empty array on a successful zero-length result", () => {
    const result: ApiResult<MyListingSummary[]> = {
      ok: true,
      data: [],
      error: null,
    };

    expect(unwrapMyListingsResult(result)).toEqual([]);
  });

  it("throws on null data with ok=true (defensive shape)", () => {
    const result: ApiResult<MyListingSummary[]> = {
      ok: true,
      data: null,
      error: null,
    };

    expect(() => unwrapMyListingsResult(result)).toThrow("Failed to load listings");
  });

  it("throws on a non-array data with ok=true (legacy envelope)", () => {
    const result = {
      ok: true,
      data: { posts: [] },
      error: null,
    } as unknown as ApiResult<MyListingSummary[]>;

    expect(() => unwrapMyListingsResult(result)).toThrow("Failed to load listings");
  });

  it("throws with the error message on a 401 failure", () => {
    const result: ApiResult<MyListingSummary[]> = {
      ok: false,
      data: null,
      error: { code: "http.401", message: "Unauthorized", statusCode: 401 },
    };

    expect(() => unwrapMyListingsResult(result)).toThrow("Unauthorized");
  });

  it("throws with the error message on a 5xx failure", () => {
    const result: ApiResult<MyListingSummary[]> = {
      ok: false,
      data: null,
      error: { code: "http.500", message: "Server error", statusCode: 500 },
    };

    expect(() => unwrapMyListingsResult(result)).toThrow("Server error");
  });

  it("throws a generic message when error is null but ok=false", () => {
    const result: ApiResult<MyListingSummary[]> = {
      ok: false,
      data: null,
      error: null,
    };

    expect(() => unwrapMyListingsResult(result)).toThrow("Failed to load listings");
  });
});