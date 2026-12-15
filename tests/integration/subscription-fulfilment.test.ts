import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Subscription Fulfilment — Correction 4",
  () => {
    it("business_subscription payment creates subscription with correct package", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("subscription gets included_listings from pricing_config", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("subscription expires_at computed from subscription_duration_days", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("fulfil_payment is idempotent for business_subscription", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("existing payment types unchanged by migration 89", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);