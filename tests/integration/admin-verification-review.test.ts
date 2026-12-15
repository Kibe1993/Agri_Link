import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("Admin Verification Review — integration", () => {
  describe("getPendingSubmissions", () => {
    it("returns only submissions with status 'submitted'", async () => {
      expect.fail("Not implemented — requires local Supabase + admin session");
    });

    it("filters by verification_type when provided", async () => {
      expect.fail("Not implemented");
    });

    it("rejects non-admin users with AuthorizationError", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("reviewSubmissionAdmin — approve", () => {
    it("transitions submission status to 'approved'", async () => {
      expect.fail("Not implemented");
    });

    it("sets business_profile.verification_status to 'verified' for business type", async () => {
      expect.fail("Not implemented");
    });

    it("sets organisation.verification_status to 'verified' for institution type", async () => {
      expect.fail("Not implemented");
    });

    it("writes audit log with action 'verification_review_approved'", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("reviewSubmissionAdmin — reject", () => {
    it("transitions submission status to 'rejected'", async () => {
      expect.fail("Not implemented");
    });

    it("sets entity verification_status to 'rejected'", async () => {
      expect.fail("Not implemented");
    });

    it("writes audit log with action 'verification_review_rejected'", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("reviewSubmissionAdmin — corrections_requested (Correction 6)", () => {
    it("transitions submission status to 'corrections_required'", async () => {
      expect.fail("Not implemented");
    });

    it("sets corrections_note on the submission", async () => {
      expect.fail("Not implemented");
    });

    it("creates verification_review record with corrections_note", async () => {
      expect.fail("Not implemented");
    });

    it("allows resubmission after corrections (status -> resubmitted)", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("getVerificationHistory", () => {
    it("returns review records for a given organisation", async () => {
      expect.fail("Not implemented");
    });

    it("returns review records for a given profile", async () => {
      expect.fail("Not implemented");
    });

    it("rejects non-admin users", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("getEvidenceRequirements", () => {
    it("returns business evidence requirements for 'business' type", async () => {
      expect.fail("Not implemented");
    });

    it("returns professional evidence requirements for 'professional' type", async () => {
      expect.fail("Not implemented");
    });

    it("returns institution evidence requirements for 'institution' type", async () => {
      expect.fail("Not implemented");
    });
  });
});