import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Search Service Offerings — P9-R2, P9-R5",
  () => {
    it("searchServiceOfferings returns active approved services", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("searchServiceOfferings filters by pricing model", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("searchServiceOfferings filters by price range", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("searchServiceOfferings filters by category", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("searchServiceOfferings paginates correctly (max 50)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);