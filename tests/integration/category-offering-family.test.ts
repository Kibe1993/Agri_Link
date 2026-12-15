import { describe, it, expect } from "vitest";
import { offeringFamilySchema } from "@/schemas/category-extension.schema";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe("Category Offering Family — schema validation (Correction 11)", () => {
  it("offeringFamilySchema accepts all 3 values", () => {
    expect(offeringFamilySchema.safeParse("physical_product").success).toBe(true);
    expect(offeringFamilySchema.safeParse("professional_service").success).toBe(true);
    expect(offeringFamilySchema.safeParse("institutional_offer").success).toBe(true);
  });

  it("offeringFamilySchema rejects invalid value", () => {
    expect(offeringFamilySchema.safeParse("invalid").success).toBe(false);
  });
});

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Category Offering Family — integration (Correction 11)",
  () => {
    it("existing categories default to physical_product", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("new professional service categories have applicable_offering_family = professional_service", async () => {
      expect.fail("Not implemented");
    });

    it("new institutional categories have applicable_offering_family = institutional_offer", async () => {
      expect.fail("Not implemented");
    });

    it("listCategoriesByOfferingFamily returns correct categories", async () => {
      expect.fail("Not implemented");
    });

    it("listTopLevelCategoriesGroupedByFamily groups correctly", async () => {
      expect.fail("Not implemented");
    });

    it("cross-market category relationships seeded", async () => {
      expect.fail("Not implemented");
    });
  },
);