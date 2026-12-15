import { describe, it, expect } from "vitest";
import {
  createInstitutionalEnquirySchema,
  respondToInstitutionalEnquirySchema,
} from "@/schemas/institutional-enquiry.schema";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

const VALID_UUID = "550e8400-e29b-41d4-a716-446655440000";

describe("institutional-enquiry.schema — validation", () => {
  it("createInstitutionalEnquirySchema accepts valid enquiry", () => {
    const result = createInstitutionalEnquirySchema.safeParse({
      institutional_offering_id: VALID_UUID,
      message: "I am interested in this loan product for my farm",
      contact_method: "telephone",
    });
    expect(result.success).toBe(true);
  });

  it("createInstitutionalEnquirySchema rejects message shorter than 10 chars", () => {
    const result = createInstitutionalEnquirySchema.safeParse({
      institutional_offering_id: VALID_UUID,
      message: "Too short",
      contact_method: "telephone",
    });
    expect(result.success).toBe(false);
  });

  it("createInstitutionalEnquirySchema rejects invalid offering_id", () => {
    const result = createInstitutionalEnquirySchema.safeParse({
      institutional_offering_id: "not-a-uuid",
      message: "I am interested in this loan product for my farm",
      contact_method: "telephone",
    });
    expect(result.success).toBe(false);
  });

  it("respondToInstitutionalEnquirySchema accepts valid response", () => {
    const result = respondToInstitutionalEnquirySchema.safeParse({
      provider_response: "Please visit our branch to apply. Bring your ID and farm records.",
    });
    expect(result.success).toBe(true);
  });

  it("respondToInstitutionalEnquirySchema rejects empty response", () => {
    const result = respondToInstitutionalEnquirySchema.safeParse({
      provider_response: "",
    });
    expect(result.success).toBe(false);
  });
});

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Institutional Enquiry Service — lifecycle (P7-R6, Correction 9)",
  () => {
    it("createEnquiry creates with status=pending (not application)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("redirectToOfficialSite records referral with referred_at and returns external URL", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("respondToEnquiry updates status to responded", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("closeEnquiry sets closed_at and status=closed", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("getEnquiriesForInstitution returns enquiries for org members only", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("non-member cannot respond to enquiry", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);