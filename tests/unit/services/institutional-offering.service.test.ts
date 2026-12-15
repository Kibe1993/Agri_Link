import { describe, it, expect } from "vitest";
import {
  createInstitutionalOfferingSchema,
  applicationMethodSchema,
  institutionalOfferingTypeSchema,
} from "@/schemas/institutional-offering.schema";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe("Institutional Offering Schema — Correction 9 (no in_app_application)", () => {
  it("applicationMethodSchema rejects in_app_application", () => {
    const result = applicationMethodSchema.safeParse("in_app_application");
    expect(result.success).toBe(false);
  });

  it("applicationMethodSchema accepts external_redirect", () => {
    expect(applicationMethodSchema.safeParse("external_redirect").success).toBe(true);
  });

  it("applicationMethodSchema accepts contact_enquiry", () => {
    expect(applicationMethodSchema.safeParse("contact_enquiry").success).toBe(true);
  });

  it("institutionalOfferingTypeSchema accepts all 6 values", () => {
    const validValues = [
      "loan",
      "financing_programme",
      "savings_product",
      "insurance_product",
      "cooperative_programme",
      "grant_initiative",
    ];
    for (const v of validValues) {
      expect(institutionalOfferingTypeSchema.safeParse(v).success).toBe(true);
    }
  });
});

describe("Institutional Offering Schema — financial range validation (Correction 10)", () => {
  const baseInput = {
    title: "Agribusiness loan product",
    organisation_id: "550e8400-e29b-41d4-a716-446655440000",
    category_id: "550e8400-e29b-41d4-a716-446655440001",
    offering_type: "loan" as const,
    application_method: "contact_enquiry" as const,
  };

  it("rejects loan_amount_min > loan_amount_max", () => {
    const result = createInstitutionalOfferingSchema.safeParse({
      ...baseInput,
      loan_amount_min: 100000,
      loan_amount_max: 50000,
    });
    expect(result.success).toBe(false);
  });

  it("accepts loan_amount_min = loan_amount_max", () => {
    const result = createInstitutionalOfferingSchema.safeParse({
      ...baseInput,
      loan_amount_min: 50000,
      loan_amount_max: 50000,
    });
    expect(result.success).toBe(true);
  });

  it("rejects interest_rate_min > interest_rate_max", () => {
    const result = createInstitutionalOfferingSchema.safeParse({
      ...baseInput,
      interest_rate_min: 15,
      interest_rate_max: 10,
    });
    expect(result.success).toBe(false);
  });

  it("rejects repayment_term_min > repayment_term_max", () => {
    const result = createInstitutionalOfferingSchema.safeParse({
      ...baseInput,
      repayment_term_min_months: 24,
      repayment_term_max_months: 12,
    });
    expect(result.success).toBe(false);
  });

  it("requires external_application_url when application_method is external_redirect", () => {
    const result = createInstitutionalOfferingSchema.safeParse({
      ...baseInput,
      application_method: "external_redirect",
      external_application_url: null,
    });
    expect(result.success).toBe(false);
  });

  it("accepts external_redirect with valid URL", () => {
    const result = createInstitutionalOfferingSchema.safeParse({
      ...baseInput,
      application_method: "external_redirect",
      external_application_url: "https://apply.example.com",
    });
    expect(result.success).toBe(true);
  });
});

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Institutional Offering Service — CRUD and org membership (Corrections 2, 9, 10)",
  () => {
    it("createInstitutionalOffering → org member owns offering", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("non-member cannot create institutional offering (403)", async () => {
      expect.fail("Not implemented");
    });

    it("staff_member (role < authorised_representative) cannot create offering", async () => {
      expect.fail("Not implemented");
    });

    it("created_by nullable, ON DELETE SET NULL works (Correction 2)", async () => {
      expect.fail("Not implemented");
    });

    it("publishInstitutionalOffering transitions draft → pending_review", async () => {
      expect.fail("Not implemented");
    });

    it("archiveInstitutionalOffering transitions active → archived", async () => {
      expect.fail("Not implemented");
    });

    it("listInstitutionalOfferings filters by offering_type", async () => {
      expect.fail("Not implemented");
    });
  },
);