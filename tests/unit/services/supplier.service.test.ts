import { describe, it, expect } from "vitest";
import { supplierOnboardingSchema } from "@/schemas/onboarding.schema";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

const VALID_PROFILE_ID = "550e8400-e29b-41d4-a716-446655440000";
const VALID_COUNTY_ID = "550e8400-e29b-41d4-a716-446655440001";

describe("supplierOnboardingSchema — validation (P5-R1)", () => {
  it("accepts a complete valid supplier onboarding input", () => {
    const input = {
      full_name: "Jane Supplier",
      phone_number: "0712345678",
      email: "jane@agrisupply.co.ke",
      county_id: VALID_COUNTY_ID,
      locality: "Industrial Area",
      business_name: "AgriSupply Kenya",
      business_type: "Limited Company",
      business_phone: "0201234567",
      business_email: "info@agrisupply.co.ke",
      business_location: "Nairobi, Industrial Area",
      business_description: "Leading supplier of agricultural inputs",
      supplied_categories: [VALID_PROFILE_ID],
    };
    const result = supplierOnboardingSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it("requires business_name (supplier must have a business)", () => {
    const input = {
      full_name: "Jane Supplier",
      phone_number: "0712345678",
      county_id: VALID_COUNTY_ID,
      business_name: "",
      business_phone: "0201234567",
      business_email: "info@agrisupply.co.ke",
      business_location: "Nairobi",
    };
    const result = supplierOnboardingSchema.safeParse(input);
    expect(result.success).toBe(false);
  });

  it("requires business_phone", () => {
    const input = {
      full_name: "Jane Supplier",
      phone_number: "0712345678",
      county_id: VALID_COUNTY_ID,
      business_name: "AgriSupply",
      business_email: "info@agrisupply.co.ke",
      business_location: "Nairobi",
    };
    const result = supplierOnboardingSchema.safeParse(input);
    expect(result.success).toBe(false);
  });

  it("requires business_email to be a valid email", () => {
    const input = {
      full_name: "Jane Supplier",
      phone_number: "0712345678",
      county_id: VALID_COUNTY_ID,
      business_name: "AgriSupply",
      business_phone: "0201234567",
      business_email: "not-an-email",
      business_location: "Nairobi",
    };
    const result = supplierOnboardingSchema.safeParse(input);
    expect(result.success).toBe(false);
  });

  it("requires business_location", () => {
    const input = {
      full_name: "Jane Supplier",
      phone_number: "0712345678",
      county_id: VALID_COUNTY_ID,
      business_name: "AgriSupply",
      business_phone: "0201234567",
      business_email: "info@agrisupply.co.ke",
      business_location: "",
    };
    const result = supplierOnboardingSchema.safeParse(input);
    expect(result.success).toBe(false);
  });

  it("accepts optional supplied_categories as array of UUIDs", () => {
    const input = {
      full_name: "Jane Supplier",
      phone_number: "0712345678",
      county_id: VALID_COUNTY_ID,
      business_name: "AgriSupply",
      business_phone: "0201234567",
      business_email: "info@agrisupply.co.ke",
      business_location: "Nairobi",
      supplied_categories: [VALID_PROFILE_ID, VALID_COUNTY_ID],
    };
    const result = supplierOnboardingSchema.safeParse(input);
    expect(result.success).toBe(true);
  });

  it("accepts input without supplied_categories (optional)", () => {
    const input = {
      full_name: "Jane Supplier",
      phone_number: "0712345678",
      county_id: VALID_COUNTY_ID,
      business_name: "AgriSupply",
      business_phone: "0201234567",
      business_email: "info@agrisupply.co.ke",
      business_location: "Nairobi",
    };
    const result = supplierOnboardingSchema.safeParse(input);
    expect(result.success).toBe(true);
  });
});

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Supplier Service — onboarding & product management (P5-R1 through P5-R6)",
  () => {
    it("onboardSupplier creates business_profile + supplier capability without wiping existing capabilities (P5-R1)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("onboardSupplier optionally creates organisation with organisation_type='supplier' (P5-R1)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("getSupplierProfile returns null for non-supplier profiles", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("getSupplierProducts returns all products for the supplier (P5-R2)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("getSupplierStorefront returns only active+approved products (P5-R4)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("getSupplierStorefront returns null for non-supplier profiles", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("getSupplierStorefront hides non-active products (P5-R4)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("isSupplier returns true for profiles with supplier capability", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("requireSupplier throws AuthorizationError for non-suppliers", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Search Service — supplier filter (P5-R5)",
  () => {
    it("searchListings with isSupplier=true returns only supplier products", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("searchListings without isSupplier preserves existing behavior (P9-R1)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("listSuppliers returns suppliers with at least one active product", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);