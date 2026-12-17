import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Integration — /api/category-mappings (admin CRUD)",
  () => {
    it("admin can GET /api/category-mappings (list active mappings)", async () => {
      expect.fail("Not implemented — requires local Supabase + dev server + admin auth");
    });

    it("admin can POST /api/category-mappings (create mapping)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("admin can PATCH /api/category-mappings/[id] (update mapping)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("non-admin GET returns 403", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("non-admin POST returns 403", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("non-admin PATCH returns 403", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("unauthenticated request returns 401", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("rejects invalid category_id UUID with 400", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);