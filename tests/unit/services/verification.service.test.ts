import { describe, it, expect } from "vitest";
import {
  createVerificationSubmissionSchema,
  updateVerificationSubmissionForCorrectionSchema,
  reviewVerificationSchema,
  verificationSubmissionStatusSchema,
} from "@/schemas/verification.schema";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

const VALID_UUID = "550e8400-e29b-41d4-a716-446655440000";

describe("verification.schema — validation (Correction 6)", () => {
  it("createVerificationSubmissionSchema accepts valid business verification", () => {
    const result = createVerificationSubmissionSchema.safeParse({
      verification_type: "business",
      evidence: [{ type: "license", description: "Business license", value: "BL-2024-001" }],
      evidence_documents: ["path/to/doc.pdf"],
    });
    expect(result.success).toBe(true);
  });

  it("createVerificationSubmissionSchema requires organisation_id for institution verification", () => {
    const result = createVerificationSubmissionSchema.safeParse({
      verification_type: "institution",
      evidence: [{ type: "registration", description: "Org registration" }],
    });
    expect(result.success).toBe(false);
  });

  it("createVerificationSubmissionSchema accepts institution with organisation_id", () => {
    const result = createVerificationSubmissionSchema.safeParse({
      verification_type: "institution",
      organisation_id: VALID_UUID,
      evidence: [{ type: "registration", description: "Org registration" }],
    });
    expect(result.success).toBe(true);
  });

  it("updateVerificationSubmissionForCorrectionSchema allows evidence update only (Correction 6)", () => {
    const result = updateVerificationSubmissionForCorrectionSchema.safeParse({
      evidence: [{ type: "license", description: "Updated license" }],
    });
    expect(result.success).toBe(true);
  });

  it("reviewVerificationSchema requires corrections_note when decision is corrections_requested", () => {
    const result = reviewVerificationSchema.safeParse({
      decision: "corrections_requested",
    });
    expect(result.success).toBe(false);
  });

  it("reviewVerificationSchema accepts corrections_requested with corrections_note", () => {
    const result = reviewVerificationSchema.safeParse({
      decision: "corrections_requested",
      corrections_note: "Please provide a clearer copy of your license",
    });
    expect(result.success).toBe(true);
  });

  it("reviewVerificationSchema accepts approved without corrections_note", () => {
    const result = reviewVerificationSchema.safeParse({
      decision: "approved",
      notes: "All documents verified",
    });
    expect(result.success).toBe(true);
  });

  it("verificationSubmissionStatusSchema has all 8 values (Correction 6)", () => {
    const validStatuses = [
      "draft", "submitted", "under_review", "approved",
      "rejected", "corrections_required", "resubmitted", "expired",
    ];
    for (const status of validStatuses) {
      expect(verificationSubmissionStatusSchema.safeParse(status).success).toBe(true);
    }
  });
});

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Verification Service — lifecycle (P6-R4, P6-R5, Correction 6)",
  () => {
    it("createSubmission creates with status=draft and submitted_by_profile_id", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("submitSubmission transitions draft → submitted", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("reviewSubmission with approved transitions to approved + entity verified", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("reviewSubmission with rejected transitions to rejected + entity rejected", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("reviewSubmission with corrections_requested sets corrections_note (Correction 6)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("updateSubmissionForCorrection transitions corrections_required → resubmitted", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("submitter cannot change verification_type during correction (Correction 6)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("reviewSubmission requires admin:verification:decide permission", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);