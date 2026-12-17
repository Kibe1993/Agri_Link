import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "pricing-bracket.service — getTokenRate",
  () => {
    it("returns token rate for bracket + activity", async () => {
      expect.fail("Not implemented — requires local Supabase with seeded bracket_token_rate");
    });

    it("returns 0 token rate when no active rate found", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("returns null bracket when bracket inactive", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("defaults currency to KES when rate missing", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "pricing-bracket.service — listBrackets",
  () => {
    it("returns only active brackets ordered by display_name", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "pricing-bracket.service — listAllTokenRates",
  () => {
    it("returns rates joined with bracket display_name and name", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("returns empty array when no rates", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "pricing-bracket.service — createPricingBracket",
  () => {
    it("creates bracket and writes audit log", async () => {
      expect.fail("Not implemented — requires local Supabase + admin session");
    });

    it("throws AuthorizationError for non-admin session", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("throws on invalid bracket name", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "pricing-bracket.service — updatePricingBracket",
  () => {
    it("updates bracket and writes audit log", async () => {
      expect.fail("Not implemented — requires local Supabase + admin session");
    });

    it("throws AuthorizationError for non-admin session", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "pricing-bracket.service — setBracketTokenRate",
  () => {
    it("upserts token rate and writes audit log", async () => {
      expect.fail("Not implemented — requires local Supabase + admin session");
    });

    it("throws AuthorizationError for non-admin session", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("throws on negative token_rate", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);