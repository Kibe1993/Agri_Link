import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/supabase/public", () => ({
  getSupabasePublic: vi.fn(),
}));

import { getSupabasePublic } from "@/lib/supabase/public";
import { calculateFee, getCreditBundles, getPricingConfig } from "@/services/payment.service";

const PRICING_ROWS = [
  { key: "listing_fee_standard", value: 100 },
  { key: "featured_upgrade", value: 200 },
  { key: "listing_renewal_fee", value: 100 },
  { key: "listing_duration_days", value: 30 },
  { key: "credit_bundle_5", value: 400 },
  { key: "credit_bundle_10", value: 700 },
  { key: "credit_bundle_20", value: 1200 },
  { key: "credit_bundle_5_credits", value: 5 },
  { key: "credit_bundle_10_credits", value: 10 },
  { key: "credit_bundle_20_credits", value: 20 },
  { key: "package_starter", value: 500 },
  { key: "package_growth", value: 1500 },
  { key: "package_premium", value: 3000 },
  { key: "buyer_request_renewal_fee", value: 0 },
];

function mockSupabase(rows: Array<{ key: string; value: number }> = PRICING_ROWS) {
  const fromMock = vi.fn().mockReturnValue({
    select: vi.fn().mockResolvedValue({ data: rows, error: null }),
  });
  vi.mocked(getSupabasePublic).mockResolvedValue({
    from: fromMock,
  } as unknown as Awaited<ReturnType<typeof getSupabasePublic>>);
  return fromMock;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("getPricingConfig", () => {
  it("returns a Map of pricing keys to numbers", async () => {
    mockSupabase();
    const pricing = await getPricingConfig();
    expect(pricing).toBeInstanceOf(Map);
    expect(pricing.get("listing_fee_standard")).toBe(100);
    expect(pricing.get("featured_upgrade")).toBe(200);
    expect(pricing.get("credit_bundle_5")).toBe(400);
  });

  it("throws on Supabase error", async () => {
    const fromMock = vi.fn().mockReturnValue({
      select: vi.fn().mockResolvedValue({ data: null, error: { message: "DB error" } }),
    });
    vi.mocked(getSupabasePublic).mockResolvedValue({
      from: fromMock,
    } as unknown as Awaited<ReturnType<typeof getSupabasePublic>>);

    await expect(getPricingConfig()).rejects.toThrow("Failed to load pricing config");
  });
});

describe("getCreditBundles", () => {
  it("returns three bundles with correct credits and prices", async () => {
    mockSupabase();
    const bundles = await getCreditBundles();
    expect(bundles).toHaveLength(3);

    const bundle5 = bundles.find((b) => b.id === "credit_bundle_5");
    expect(bundle5).toEqual({ id: "credit_bundle_5", credits: 5, price: 400, label: "5 Credits" });

    const bundle10 = bundles.find((b) => b.id === "credit_bundle_10");
    expect(bundle10).toEqual({ id: "credit_bundle_10", credits: 10, price: 700, label: "10 Credits" });

    const bundle20 = bundles.find((b) => b.id === "credit_bundle_20");
    expect(bundle20).toEqual({ id: "credit_bundle_20", credits: 20, price: 1200, label: "20 Credits" });
  });

  it("falls back to parsing credit count from bundle ID", async () => {
    mockSupabase(PRICING_ROWS.filter((r) => !r.key.endsWith("_credits")));
    const bundles = await getCreditBundles();
    const bundle5 = bundles.find((b) => b.id === "credit_bundle_5");
    expect(bundle5?.credits).toBe(5);
  });

  it("defaults price to 0 when key missing", async () => {
    mockSupabase(PRICING_ROWS.filter((r) => r.key !== "credit_bundle_5"));
    const bundles = await getCreditBundles();
    const bundle5 = bundles.find((b) => b.id === "credit_bundle_5");
    expect(bundle5?.price).toBe(0);
  });
});

describe("calculateFee", () => {
  it("returns listing_fee_standard for listing_fee purpose", async () => {
    mockSupabase();
    const fee = await calculateFee("listing_fee");
    expect(fee).toBe(100);
  });

  it("returns featured_upgrade for featured_upgrade purpose", async () => {
    mockSupabase();
    const fee = await calculateFee("featured_upgrade");
    expect(fee).toBe(200);
  });

  it("returns listing_renewal_fee for renewal purpose", async () => {
    mockSupabase();
    const fee = await calculateFee("renewal");
    expect(fee).toBe(100);
  });

  it("returns bundle price for credit_bundle purpose", async () => {
    mockSupabase();
    const fee = await calculateFee("credit_bundle", { bundleId: "credit_bundle_10" });
    expect(fee).toBe(700);
  });

  it("throws NotFoundError for unknown credit bundle", async () => {
    mockSupabase();
    await expect(
      calculateFee("credit_bundle", { bundleId: "credit_bundle_999" }),
    ).rejects.toThrow("Unknown credit bundle");
  });

  it("returns package price for business_subscription purpose", async () => {
    mockSupabase();
    expect(await calculateFee("business_subscription", { package: "starter" })).toBe(500);
    expect(await calculateFee("business_subscription", { package: "growth" })).toBe(1500);
    expect(await calculateFee("business_subscription", { package: "premium" })).toBe(3000);
  });

  it("defaults to starter package when package not specified", async () => {
    mockSupabase();
    const fee = await calculateFee("business_subscription");
    expect(fee).toBe(500);
  });

  it("falls back to 100 when listing_fee_standard key missing", async () => {
    mockSupabase(PRICING_ROWS.filter((r) => r.key !== "listing_fee_standard"));
    const fee = await calculateFee("listing_fee");
    expect(fee).toBe(100);
  });

  it("falls back to 200 when featured_upgrade key missing", async () => {
    mockSupabase(PRICING_ROWS.filter((r) => r.key !== "featured_upgrade"));
    const fee = await calculateFee("featured_upgrade");
    expect(fee).toBe(200);
  });

  it("falls back to 500 when package key missing", async () => {
    mockSupabase(PRICING_ROWS.filter((r) => r.key !== "package_starter"));
    const fee = await calculateFee("business_subscription", { package: "starter" });
    expect(fee).toBe(500);
  });
});