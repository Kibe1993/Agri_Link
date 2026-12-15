import { describe, it, expect } from "vitest";
import { createServiceEnquirySchema, respondToEnquirySchema } from "@/schemas/service-enquiry.schema";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

const VALID_UUID = "550e8400-e29b-41d4-a716-446655440000";

describe("service-enquiry.schema — validation", () => {
  it("createServiceEnquirySchema accepts valid enquiry", () => {
    const result = createServiceEnquirySchema.safeParse({
      service_offering_id: VALID_UUID,
      message: "I need help with soil testing on my farm",
      contact_method: "telephone",
    });
    expect(result.success).toBe(true);
  });

  it("createServiceEnquirySchema rejects message shorter than 10 chars", () => {
    const result = createServiceEnquirySchema.safeParse({
      service_offering_id: VALID_UUID,
      message: "Too short",
      contact_method: "telephone",
    });
    expect(result.success).toBe(false);
  });

  it("createServiceEnquirySchema rejects invalid service_offering_id", () => {
    const result = createServiceEnquirySchema.safeParse({
      service_offering_id: "not-a-uuid",
      message: "I need help with soil testing on my farm",
      contact_method: "telephone",
    });
    expect(result.success).toBe(false);
  });

  it("respondToEnquirySchema accepts valid response", () => {
    const result = respondToEnquirySchema.safeParse({
      provider_response: "Yes, I can help. My rate is KES 5000 per visit.",
    });
    expect(result.success).toBe(true);
  });

  it("respondToEnquirySchema rejects empty response", () => {
    const result = respondToEnquirySchema.safeParse({
      provider_response: "",
    });
    expect(result.success).toBe(false);
  });
});

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Service Enquiry Service — lifecycle (P6-R7)",
  () => {
    it("createEnquiry creates with status=pending", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("createEnquiry rejects enquiring about own service", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("respondToEnquiry transitions pending → responded", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("closeEnquiry transitions to closed", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("only provider can respond to enquiry", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("getEnquiriesForProvider returns enquiries for provider's offerings", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);