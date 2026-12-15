import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("Admin Organisation Management — integration", () => {
  describe("getAdminOrganisations", () => {
    it("returns all organisations with member count and owner name", async () => {
      expect.fail("Not implemented — requires local Supabase + admin session");
    });

    it("filters by organisation_type", async () => {
      expect.fail("Not implemented");
    });

    it("filters by verification_status", async () => {
      expect.fail("Not implemented");
    });

    it("filters by status (active/suspended/dissolved)", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("suspendOrganisation", () => {
    it("sets organisation status to 'suspended'", async () => {
      expect.fail("Not implemented");
    });

    it("writes audit log with action 'organisation_suspend'", async () => {
      expect.fail("Not implemented");
    });

    it("rejects non-admin users with AuthorizationError", async () => {
      expect.fail("Not implemented");
    });

    it("requires 'admin:organisations:manage' permission", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("reactivateOrganisation", () => {
    it("sets organisation status to 'active'", async () => {
      expect.fail("Not implemented");
    });

    it("writes audit log with action 'organisation_reactivate'", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("dissolveOrganisation", () => {
    it("removes all organisation members first", async () => {
      expect.fail("Not implemented");
    });

    it("deletes the organisation record", async () => {
      expect.fail("Not implemented");
    });

    it("writes audit log with action 'organisation_dissolve'", async () => {
      expect.fail("Not implemented");
    });

    it("requires 'admin:organisations:manage' permission", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("RLS enforcement", () => {
    it("organisation member can read own organisation", async () => {
      expect.fail("Not implemented");
    });

    it("non-member cannot read organisation via authenticated client", async () => {
      expect.fail("Not implemented");
    });

    it("only admin can suspend/reactivate/dissolve via service role", async () => {
      expect.fail("Not implemented");
    });
  });
});