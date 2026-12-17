import { describe, it, expect } from "vitest";
import { validateStateCombination } from "@/services/listing-state.service";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe("Payment enforcement — state validation (pure function)", () => {
  it("commercial listing cannot be published without paid payment", () => {
    const result = validateStateCombination("unpaid", "eligible", "verified", "approved", "published", true);
    expect(result.valid).toBe(false);
  });

  it("community listing can be published without payment", () => {
    const result = validateStateCombination(null, "not_applicable", "unverified", "approved", "published", false);
    expect(result.valid).toBe(true);
  });

  it("commercial listing with paid payment can be published", () => {
    const result = validateStateCombination("paid", "consumed", "verified", "approved", "published", true);
    expect(result.valid).toBe(true);
  });

  it("commercial listing with pending payment cannot be published", () => {
    const result = validateStateCombination("pending", "eligible", "verified", "approved", "published", true);
    expect(result.valid).toBe(false);
  });

  it("commercial listing with failed payment cannot be published", () => {
    const result = validateStateCombination("failed", "eligible", "verified", "approved", "published", true);
    expect(result.valid).toBe(false);
  });
});

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Payment enforcement — DB-backed",
  () => {
    it("browser-supplied isCommercial=false for commercial category → backend reclassifies", async () => {
      expect.fail("Not implemented — requires local Supabase with seeded categories");
    });

    it("browser-supplied commercialBracket ignored, server resolves from category", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("payment bound to single listing (no reuse across listings)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("failed payment → listing not published", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("community listing publishes without payment (200)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);