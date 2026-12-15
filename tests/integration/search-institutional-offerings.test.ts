import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Search Institutional Offerings — P9-R2, P9-R5",
  () => {
    it("searchInstitutionalOfferings returns active approved offerings", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("searchInstitutionalOfferings filters by institution type", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("searchInstitutionalOfferings filters by offering type", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("searchInstitutionalOfferings filters by loan amount range", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("searchInstitutionalOfferings only returns verified institutions", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);