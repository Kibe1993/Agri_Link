import { describe, it, expect } from "vitest";
import { createInstitutionalOfferingSchema } from "@/schemas/institutional-offering.schema";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe("Financial Range Constraints — schema validation (Correction 10)", () => {
  const baseInput = {
    title: "Test financial product",
    organisation_id: "550e8400-e29b-41d4-a716-446655440000",
    category_id: "550e8400-e29b-41d4-a716-446655440001",
    offering_type: "loan" as const,
    application_method: "contact_enquiry" as const,
  };

  it("rejects loan_amount_min > loan_amount_max", () => {
    const result = createInstitutionalOfferingSchema.safeParse({
      ...baseInput,
      loan_amount_min: 200000,
      loan_amount_max: 100000,
    });
    expect(result.success).toBe(false);
  });

  it("rejects interest_rate_min > interest_rate_max", () => {
    const result = createInstitutionalOfferingSchema.safeParse({
      ...baseInput,
      interest_rate_min: 25,
      interest_rate_max: 15,
    });
    expect(result.success).toBe(false);
  });

  it("rejects repayment_term_min > repayment_term_max", () => {
    const result = createInstitutionalOfferingSchema.safeParse({
      ...baseInput,
      repayment_term_min_months: 36,
      repayment_term_max_months: 24,
    });
    expect(result.success).toBe(false);
  });

  it("accepts valid ranges", () => {
    const result = createInstitutionalOfferingSchema.safeParse({
      ...baseInput,
      loan_amount_min: 10000,
      loan_amount_max: 500000,
      interest_rate_min: 5,
      interest_rate_max: 15,
      repayment_term_min_months: 3,
      repayment_term_max_months: 36,
    });
    expect(result.success).toBe(true);
  });

  it("accepts when only min values are set (max is null)", () => {
    const result = createInstitutionalOfferingSchema.safeParse({
      ...baseInput,
      loan_amount_min: 10000,
      loan_amount_max: null,
    });
    expect(result.success).toBe(true);
  });

  it("accepts when only max values are set (min is null)", () => {
    const result = createInstitutionalOfferingSchema.safeParse({
      ...baseInput,
      interest_rate_min: null,
      interest_rate_max: 20,
    });
    expect(result.success).toBe(true);
  });
});

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Financial Range Constraints — DB CHECK enforcement (Correction 10)",
  () => {
    it("DB rejects loan_amount_min > loan_amount_max", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("DB rejects interest_rate_min > interest_rate_max", async () => {
      expect.fail("Not implemented");
    });

    it("DB rejects repayment_term_min > repayment_term_max", async () => {
      expect.fail("Not implemented");
    });
  },
);