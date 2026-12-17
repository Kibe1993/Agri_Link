import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Scenario 14 — Ambiguous classification resolution",
  () => {
    it("category with no mapping returns source=unmapped", async () => {
      expect.fail("Not implemented — requires local Supabase with seeded categories");
    });

    it("multiple conflicting mappings return source=ambiguous", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("user clarification resolves ambiguous bracket", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("resolved bracket shows pricing to user", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);