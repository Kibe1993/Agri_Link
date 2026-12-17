import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Scenario 8 — Paid but rejected → refund",
  () => {
    it("admin rejection of paid listing triggers refund", async () => {
      expect.fail("Not implemented — requires local Supabase with seeded payment + listing");
    });

    it("payment_state transitions to refunded after rejection", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("credit_transaction has refund/reversal entry", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("publication remains unpublished after rejection", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);