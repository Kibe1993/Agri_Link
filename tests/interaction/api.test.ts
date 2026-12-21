import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "interaction API — all 12 routes, happy + error paths",
  () => {
    it("GET /api/offerings/{category}/{offeringId}/comments — 200 paginated", async () => {
      expect.fail("Requires local Supabase + dev server");
    });

    it("POST /api/offerings/{category}/{offeringId}/comments — 201 created", async () => {
      expect.fail("Requires local Supabase + dev server");
    });

    it("PUT /api/offerings/{category}/{offeringId}/reaction — 200 updated", async () => {
      expect.fail("Requires local Supabase + dev server");
    });

    it("POST /api/offerings/{category}/{offeringId}/share — 201 recorded", async () => {
      expect.fail("Requires local Supabase + dev server");
    });

    it("GET /api/comments/{id}/replies — 200 paginated", async () => {
      expect.fail("Requires local Supabase + dev server");
    });

    it("POST /api/comments/{id}/replies — 201 created", async () => {
      expect.fail("Requires local Supabase + dev server");
    });

    it("PATCH /api/comments/{id} — 200 edited", async () => {
      expect.fail("Requires local Supabase + dev server");
    });

    it("DELETE /api/comments/{id} — 200 deleted", async () => {
      expect.fail("Requires local Supabase + dev server");
    });

    it("PUT /api/comments/{id}/reaction — 200 updated", async () => {
      expect.fail("Requires local Supabase + dev server");
    });

    it("POST /api/comments/{id}/reports — 201 reported", async () => {
      expect.fail("Requires local Supabase + dev server");
    });

    it("GET /api/admin/comments/reports — 200 queue", async () => {
      expect.fail("Requires local Supabase + dev server + admin auth");
    });

    it("POST /api/admin/comments/{id}/decision — 200 decided", async () => {
      expect.fail("Requires local Supabase + dev server + admin auth");
    });
  },
);