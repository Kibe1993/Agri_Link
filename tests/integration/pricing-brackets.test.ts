import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Integration — /api/pricing-brackets (admin CRUD)",
  () => {
    it("admin can GET /api/pricing-brackets (list active brackets)", async () => {
      expect.fail("Not implemented — requires local Supabase + dev server + admin auth");
    });

    it("admin can POST /api/pricing-brackets (create bracket)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("admin can PATCH /api/pricing-brackets/[id] (update bracket)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("admin can GET /api/pricing-brackets/[id]/rates (list rates)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("admin can POST /api/pricing-brackets/[id]/rates (set token rate)", async () => {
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
  },
);