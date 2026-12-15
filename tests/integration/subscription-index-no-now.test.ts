import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Subscription Index — Correction 1 (no now() in index)",
  () => {
    it("idx_subscription_profile_active is a plain composite index", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("idx_subscription_org_active is a plain composite index", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("active subscription query uses WHERE expires_at > now() at query time", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);