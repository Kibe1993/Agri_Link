import { describe, it, expect } from "vitest";
import {
  createInstitutionSchema,
  updateInstitutionSchema,
  institutionTypeSchema,
} from "@/schemas/institution-profile.schema";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe("institution-profile.schema — validation", () => {
  it("createInstitutionSchema accepts valid SACCO", () => {
    const result = createInstitutionSchema.safeParse({
      name: "Kiambu Farmers SACCO",
      organisation_type: "sacco",
      description: "A savings and credit cooperative for farmers",
      email: "info@kiambusacco.co.ke",
      phone: "+254700123456",
      location_text: "Kiambu, Kenya",
      website: "https://kiambusacco.co.ke",
    });
    expect(result.success).toBe(true);
  });

  it("createInstitutionSchema accepts valid bank", () => {
    const result = createInstitutionSchema.safeParse({
      name: "AgriBank Kenya",
      organisation_type: "bank",
      email: "loans@agribank.co.ke",
      phone: "+254700987654",
    });
    expect(result.success).toBe(true);
  });

  it("createInstitutionSchema rejects empty name", () => {
    const result = createInstitutionSchema.safeParse({
      name: "",
      organisation_type: "sacco",
    });
    expect(result.success).toBe(false);
  });

  it("createInstitutionSchema rejects invalid organisation_type", () => {
    const result = createInstitutionSchema.safeParse({
      name: "Test Institution",
      organisation_type: "invalid_type",
    });
    expect(result.success).toBe(false);
  });

  it("createInstitutionSchema rejects invalid email", () => {
    const result = createInstitutionSchema.safeParse({
      name: "Test Institution",
      organisation_type: "sacco",
      email: "not-an-email",
    });
    expect(result.success).toBe(false);
  });

  it("institutionTypeSchema accepts all valid types", () => {
    const validTypes = [
      "sacco",
      "bank",
      "microfinance",
      "insurance",
      "cooperative",
      "development_organisation",
      "programme",
    ];
    for (const type of validTypes) {
      expect(institutionTypeSchema.safeParse(type).success).toBe(true);
    }
  });

  it("updateInstitutionSchema accepts partial update", () => {
    const result = updateInstitutionSchema.safeParse({
      description: "Updated description for the institution",
    });
    expect(result.success).toBe(true);
  });

  it("updateInstitutionSchema accepts logo_url", () => {
    const result = updateInstitutionSchema.safeParse({
      logo_url: "https://example.com/logo.png",
    });
    expect(result.success).toBe(true);
  });
});

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Institution Profile Service — lifecycle (P7-R1, P7-R3)",
  () => {
    it("createInstitution creates organisation + owner membership + capability", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("updateInstitutionProfile allows org members only", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("getInstitution returns active organisation", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("getInstitutionsByType filters by organisation_type", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("isInstitutionMember returns true for active member", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("getMyInstitution returns first active membership org", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);