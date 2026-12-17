import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Integration — POST /api/posts/create",
  () => {
    it("creates listing with valid input + paid activity", async () => {
      expect.fail("Not implemented — requires local Supabase + dev server + auth");
    });

    it("classification resolved server-side from category + activity", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("payment options returned for commercial listing", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("no payment options for community (start_discussion) listing", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("browser-supplied isCommercial flag ignored — server reclassifies", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("browser-supplied commercialBracket ignored — server resolves from category", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("rejects invalid input with 400 + Zod errors", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("rejects unauthenticated request with 401", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);