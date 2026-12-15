import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Subscription Ownership — Correction 4 (exactly-one-subscriber)",
  () => {
    it("individual subscription: profile_id set, organisation_id NULL", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("organisation subscription: organisation_id set, profile_id NULL", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("both NULL rejected by CHECK constraint", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("both set rejected by CHECK constraint", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("payment_reference is unique per subscription", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);