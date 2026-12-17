import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Pricing snapshot immutability",
  () => {
    it("pricing_snapshot recorded at publish with bracket, token_rate, rule_key, resolved_at", async () => {
      expect.fail("Not implemented — requires local Supabase with seeded bracket_token_rate");
    });

    it("admin token rate change does not alter existing listing pricing_snapshot", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("republish/renew captures new pricing_snapshot with updated rate", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("historical transaction retains original pricing_snapshot after rate change", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("pricing_snapshot is JSON-immutable (no update path mutates it)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);