import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("Admin Moderation Extended — integration", () => {
  describe("getModerationQueue with family filter", () => {
    it("returns only listings when family='listing'", async () => {
      expect.fail("Not implemented — requires local Supabase + admin session");
    });

    it("returns only service offerings when family='service'", async () => {
      expect.fail("Not implemented");
    });

    it("returns only institutional offerings when family='institutional'", async () => {
      expect.fail("Not implemented");
    });

    it("returns all types when family is undefined", async () => {
      expect.fail("Not implemented");
    });

    it("sets family field on each queue item", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("decideServiceOffering", () => {
    it("approve transitions status to 'active' and moderation_status to 'approved'", async () => {
      expect.fail("Not implemented");
    });

    it("reject transitions status to 'rejected' and moderation_status to 'rejected'", async () => {
      expect.fail("Not implemented");
    });

    it("corrections sets moderation_status to 'corrections_requested'", async () => {
      expect.fail("Not implemented");
    });

    it("suspend transitions status to 'suspended'", async () => {
      expect.fail("Not implemented");
    });

    it("writes audit log with entity_type 'service_offering'", async () => {
      expect.fail("Not implemented");
    });

    it("sends notification to provider on decision", async () => {
      expect.fail("Not implemented");
    });

    it("requires 'moderation:decide' permission", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("decideInstitutionalOffering", () => {
    it("approve transitions status to 'active' and moderation_status to 'approved'", async () => {
      expect.fail("Not implemented");
    });

    it("reject transitions status to 'rejected' and moderation_status to 'rejected'", async () => {
      expect.fail("Not implemented");
    });

    it("corrections sets moderation_status to 'corrections_requested'", async () => {
      expect.fail("Not implemented");
    });

    it("suspend transitions status to 'suspended'", async () => {
      expect.fail("Not implemented");
    });

    it("writes audit log with entity_type 'institutional_offering'", async () => {
      expect.fail("Not implemented");
    });

    it("sends notification to creator on decision", async () => {
      expect.fail("Not implemented");
    });

    it("requires 'moderation:decide' permission", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("Family-specific review criteria (§9.5)", () => {
    it("listings: check price, category, images, description", async () => {
      expect.fail("Not implemented");
    });

    it("service offerings: check provider verification, pricing model, category", async () => {
      expect.fail("Not implemented");
    });

    it("institutional offerings: check organisation verification, offering type, eligibility", async () => {
      expect.fail("Not implemented");
    });
  });
});