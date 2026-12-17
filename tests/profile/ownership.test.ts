import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Scenario 11 — Ownership bypass prevented",
  () => {
    it("non-owner PATCH /api/listings/[id] returns 403 AuthorizationError", async () => {
      expect.fail("Not implemented — requires local Supabase + two test users + listing");
    });

    it("listing unchanged after non-owner patch attempt", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("non-owner cannot transition listing state", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("non-owner cannot reclassify listing", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("admin can manage any listing (override)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);