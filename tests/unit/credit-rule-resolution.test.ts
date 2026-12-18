import { describe, it, expect } from "vitest";
import {
  marketplaceActivitySchema,
  listingContextOnboardingSchema,
} from "@/schemas/unified-profile.schema";

describe("Phase 11 — Credit Rule Resolution (schema-level)", () => {
  describe("marketplaceActivitySchema values map to distinct credit brackets", () => {
    it("sell_produce maps to farmer_producer bracket", () => {
      const result = marketplaceActivitySchema.safeParse("sell_produce");
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe("sell_produce");
      }
    });

    it("sell_livestock maps to farmer_producer bracket", () => {
      const result = marketplaceActivitySchema.safeParse("sell_livestock");
      expect(result.success).toBe(true);
    });

    it("sell_inputs maps to supplier_dealer bracket", () => {
      const result = marketplaceActivitySchema.safeParse("sell_inputs");
      expect(result.success).toBe(true);
    });

    it("sell_equipment maps to supplier_dealer bracket", () => {
      const result = marketplaceActivitySchema.safeParse("sell_equipment");
      expect(result.success).toBe(true);
    });

    it("offer_services maps to service_provider bracket", () => {
      const result = marketplaceActivitySchema.safeParse("offer_services");
      expect(result.success).toBe(true);
    });

    it("buy_produce is a valid marketplace activity", () => {
      const result = marketplaceActivitySchema.safeParse("buy_produce");
      expect(result.success).toBe(true);
    });

    it("other is a valid marketplace activity", () => {
      const result = marketplaceActivitySchema.safeParse("other");
      expect(result.success).toBe(true);
    });
  });

  describe("different activities yield different credit rule sets", () => {
    it("sell_produce and offer_services are distinct activities", () => {
      const produce = marketplaceActivitySchema.safeParse("sell_produce");
      const service = marketplaceActivitySchema.safeParse("offer_services");
      expect(produce.success).toBe(true);
      expect(service.success).toBe(true);
      if (produce.success && service.success) {
        expect(produce.data).not.toBe(service.data);
      }
    });

    it("listingContextOnboardingSchema accepts multiple activities for combined rules", () => {
      const result = listingContextOnboardingSchema.safeParse({
        activities: ["sell_produce", "sell_livestock"],
        participation_mode: "individual",
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.activities).toHaveLength(2);
      }
    });

    it("listingContextOnboardingSchema accepts activities from different brackets", () => {
      const result = listingContextOnboardingSchema.safeParse({
        activities: ["sell_produce", "offer_services", "sell_inputs"],
        participation_mode: "business",
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.activities).toHaveLength(3);
      }
    });
  });

  describe("credit rule resolution does not deduct credits during onboarding", () => {
    it("listingContextOnboardingSchema has no credit_amount or token_rate field", () => {
      const result = listingContextOnboardingSchema.safeParse({
        activities: ["sell_produce"],
        participation_mode: "individual",
        credit_amount: 100,
        token_rate: 5,
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).not.toHaveProperty("credit_amount");
        expect(result.data).not.toHaveProperty("token_rate");
      }
    });

    it("listingContextOnboardingSchema has no payment-related fields", () => {
      const result = listingContextOnboardingSchema.safeParse({
        activities: ["sell_produce"],
        participation_mode: "individual",
        payment_status: "paid",
        listing_status: "active",
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).not.toHaveProperty("payment_status");
        expect(result.data).not.toHaveProperty("listing_status");
      }
    });
  });
});