import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Integration — /api/profile/[username]/* routes",
  () => {
    it("owner can GET /api/profile/[username]/credits", async () => {
      expect.fail("Not implemented — requires local Supabase + dev server + auth");
    });

    it("visitor GET /api/profile/[username]/credits returns 403", async () => {
      expect.fail("Not implemented — requires local Supabase + dev server");
    });

    it("owner can GET /api/profile/[username]/payments", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("visitor GET /api/profile/[username]/payments returns 403", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("owner can GET /api/profile/[username]/settings", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("owner can PATCH /api/profile/[username]/settings", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("owner can GET /api/profile/[username]/posts", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("visitor can GET /api/profile/[username]/posts (public)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("owner can GET /api/profile/[username]/subscriptions", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("owner can GET /api/profile/[username]/saved", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("owner can GET /api/profile/[username]/verification", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("non-existent username returns 404", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);