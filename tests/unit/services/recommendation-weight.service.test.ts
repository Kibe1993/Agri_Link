import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/supabase/service-role", () => ({
  getSupabaseServiceRole: vi.fn(),
}));

vi.mock("@/services/audit.service", () => ({
  writeAuditLog: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/logger", () => ({
  logError: vi.fn(),
  logInfo: vi.fn(),
  logWarning: vi.fn(),
}));

import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { logError } from "@/lib/logger";
import { getWeights, updateWeights, invalidateCache } from "@/services/recommendation-weight.service";
import type { RecommendationWeights } from "@/types/recommendation.types";

const VALID_WEIGHTS: RecommendationWeights = {
  category_match: 30,
  geographic_relevance: 25,
  attribute_compatibility: 20,
  price_compatibility: 10,
  listing_freshness: 10,
  seller_reliability: 5,
};

function mockWeightQuery(rows: Array<{ weight_key: string; weight_value: number }>) {
  const selectMock = vi.fn().mockResolvedValue({ data: rows, error: null });
  vi.mocked(getSupabaseServiceRole).mockResolvedValue({
    from: vi.fn(() => ({
      select: selectMock,
      update: vi.fn(() => ({
        eq: vi.fn().mockResolvedValue({ error: null }),
      })),
    })),
  } as unknown as Awaited<ReturnType<typeof getSupabaseServiceRole>>);
  return selectMock;
}

beforeEach(() => {
  vi.clearAllMocks();
  invalidateCache();
});

describe("getWeights — validation and fallback", () => {
  it("returns DB weights when valid (sum=100, all keys present, non-negative)", async () => {
    const rows = [
      { weight_key: "category_match", weight_value: 30 },
      { weight_key: "geographic_relevance", weight_value: 25 },
      { weight_key: "attribute_compatibility", weight_value: 20 },
      { weight_key: "price_compatibility", weight_value: 10 },
      { weight_key: "listing_freshness", weight_value: 10 },
      { weight_key: "seller_reliability", weight_value: 5 },
    ];
    mockWeightQuery(rows);

    const weights = await getWeights();

    expect(weights).toEqual(VALID_WEIGHTS);
    expect(logError).not.toHaveBeenCalled();
  });

  it("falls back to defaults and logs when weights sum != 100", async () => {
    const rows = [
      { weight_key: "category_match", weight_value: 50 },
      { weight_key: "geographic_relevance", weight_value: 50 },
      { weight_key: "attribute_compatibility", weight_value: 50 },
      { weight_key: "price_compatibility", weight_value: 50 },
      { weight_key: "listing_freshness", weight_value: 50 },
      { weight_key: "seller_reliability", weight_value: 50 },
    ];
    mockWeightQuery(rows);

    const weights = await getWeights();

    expect(weights).toEqual(VALID_WEIGHTS);
    expect(logError).toHaveBeenCalledWith(
      "recommendation.weights.fallback",
      expect.objectContaining({ reason: "invalid_sum_or_negative" }),
    );
  });

  it("falls back to defaults and logs when a weight is negative", async () => {
    const rows = [
      { weight_key: "category_match", weight_value: -10 },
      { weight_key: "geographic_relevance", weight_value: 50 },
      { weight_key: "attribute_compatibility", weight_value: 20 },
      { weight_key: "price_compatibility", weight_value: 20 },
      { weight_key: "listing_freshness", weight_value: 10 },
      { weight_key: "seller_reliability", weight_value: 10 },
    ];
    mockWeightQuery(rows);

    const weights = await getWeights();

    expect(weights).toEqual(VALID_WEIGHTS);
    expect(logError).toHaveBeenCalledWith(
      "recommendation.weights.fallback",
      expect.objectContaining({ reason: "invalid_sum_or_negative" }),
    );
  });

  it("falls back to defaults and logs on DB error", async () => {
    const selectMock = vi.fn().mockResolvedValue({ data: null, error: { message: "DB down" } });
    vi.mocked(getSupabaseServiceRole).mockResolvedValue({
      from: vi.fn(() => ({
        select: selectMock,
      })),
    } as unknown as Awaited<ReturnType<typeof getSupabaseServiceRole>>);

    const weights = await getWeights();

    expect(weights).toEqual(VALID_WEIGHTS);
    expect(logError).toHaveBeenCalledWith(
      "recommendation.weights.fallback",
      expect.objectContaining({ reason: "db_error" }),
    );
  });

  it("falls back to defaults and logs on empty result", async () => {
    const selectMock = vi.fn().mockResolvedValue({ data: [], error: null });
    vi.mocked(getSupabaseServiceRole).mockResolvedValue({
      from: vi.fn(() => ({
        select: selectMock,
      })),
    } as unknown as Awaited<ReturnType<typeof getSupabaseServiceRole>>);

    const weights = await getWeights();

    expect(weights).toEqual(VALID_WEIGHTS);
    expect(logError).toHaveBeenCalledWith(
      "recommendation.weights.fallback",
      expect.objectContaining({ reason: "empty_result" }),
    );
  });
});

describe("updateWeights — validation", () => {
  it("throws when weights do not sum to 100", async () => {
    mockWeightQuery([]);

    await expect(
      updateWeights(
        [
          { weight_key: "category_match", weight_value: 50 },
          { weight_key: "geographic_relevance", weight_value: 60 },
        ],
        "admin-1",
      ),
    ).rejects.toThrow(/sum to 100/);
  });

  it("throws when a weight is negative", async () => {
    mockWeightQuery([]);

    await expect(
      updateWeights(
        [
          { weight_key: "category_match", weight_value: -10 },
          { weight_key: "geographic_relevance", weight_value: 110 },
        ],
        "admin-1",
      ),
    ).rejects.toThrow(/negative/);
  });
});