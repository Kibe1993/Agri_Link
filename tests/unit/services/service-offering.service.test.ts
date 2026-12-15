import { describe, it, expect } from "vitest";
import {
  createServiceOfferingSchema,
  servicePricingModelSchema,
  offeringStatusSchema,
} from "@/schemas/service-offering.schema";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe("Service Offering Schema — pricing model validation (Correction 10)", () => {
  it("rejects fixed_price without price", () => {
    const result = createServiceOfferingSchema.safeParse({
      title: "Veterinary consultation",
      category_id: "550e8400-e29b-41d4-a716-446655440000",
      pricing_model: "fixed_price",
      price: null,
    });
    expect(result.success).toBe(false);
  });

  it("accepts quote_required without price", () => {
    const result = createServiceOfferingSchema.safeParse({
      title: "Custom farm consultancy",
      category_id: "550e8400-e29b-41d4-a716-446655440000",
      pricing_model: "quote_required",
      price: null,
    });
    expect(result.success).toBe(true);
  });

  it("rejects negative price", () => {
    const result = createServiceOfferingSchema.safeParse({
      title: "Soil testing service",
      category_id: "550e8400-e29b-41d4-a716-446655440000",
      pricing_model: "fixed_price",
      price: -100,
    });
    expect(result.success).toBe(false);
  });

  it("accepts zero price for fixed_price", () => {
    const result = createServiceOfferingSchema.safeParse({
      title: "Free consultation",
      category_id: "550e8400-e29b-41d4-a716-446655440000",
      pricing_model: "fixed_price",
      price: 0,
    });
    expect(result.success).toBe(true);
  });

  it("servicePricingModelSchema accepts all 7 values", () => {
    const validValues = [
      "fixed_price",
      "starting_price",
      "hourly_rate",
      "per_acre_rate",
      "per_animal_rate",
      "consultation_fee",
      "quote_required",
    ];
    for (const v of validValues) {
      expect(servicePricingModelSchema.safeParse(v).success).toBe(true);
    }
  });

  it("offeringStatusSchema accepts all 8 values", () => {
    const validValues = [
      "draft",
      "awaiting_payment",
      "pending_review",
      "active",
      "rejected",
      "paused",
      "suspended",
      "archived",
    ];
    for (const v of validValues) {
      expect(offeringStatusSchema.safeParse(v).success).toBe(true);
    }
  });
});

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Service Offering Service — CRUD and ownership (Corrections 3, 10)",
  () => {
    it("createServiceOffering → provider owns offering", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("non-provider cannot create offering", async () => {
      expect.fail("Not implemented");
    });

    it("org-owned offering survives creator deletion (Correction 3)", async () => {
      expect.fail("Not implemented");
    });

    it("publishServiceOffering transitions draft → pending_review", async () => {
      expect.fail("Not implemented");
    });

    it("archiveServiceOffering transitions active → archived", async () => {
      expect.fail("Not implemented");
    });

    it("non-owner cannot update offering (403)", async () => {
      expect.fail("Not implemented");
    });

    it("listServiceOfferings filters by category and pricing_model", async () => {
      expect.fail("Not implemented");
    });
  },
);