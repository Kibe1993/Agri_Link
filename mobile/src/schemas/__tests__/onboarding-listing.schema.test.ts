import { listingContextOnboardingSchema, marketplaceActivityEnum, participationModeEnum } from "@/schemas/onboarding-listing.schema";

describe("onboarding-listing.schema", () => {
  describe("marketplaceActivityEnum", () => {
    const validActivities = [
      "sell_produce",
      "sell_livestock",
      "sell_inputs",
      "offer_services",
      "sell_equipment",
      "buy_produce",
      "other",
    ];

    for (const activity of validActivities) {
      it(`accepts: ${activity}`, () => {
        expect(marketplaceActivityEnum.safeParse(activity).success).toBe(true);
      });
    }

    it("rejects invalid activity", () => {
      expect(marketplaceActivityEnum.safeParse("invalid").success).toBe(false);
    });
  });

  describe("participationModeEnum", () => {
    it("accepts individual", () => {
      expect(participationModeEnum.safeParse("individual").success).toBe(true);
    });

    it("accepts business", () => {
      expect(participationModeEnum.safeParse("business").success).toBe(true);
    });

    it("rejects invalid mode", () => {
      expect(participationModeEnum.safeParse("organisation").success).toBe(false);
    });
  });

  describe("listingContextOnboardingSchema", () => {
    it("accepts valid input with one activity", () => {
      const result = listingContextOnboardingSchema.safeParse({
        activities: ["sell_produce"],
        participation_mode: "individual",
      });
      expect(result.success).toBe(true);
    });

    it("accepts multiple activities", () => {
      const result = listingContextOnboardingSchema.safeParse({
        activities: ["sell_produce", "sell_livestock", "offer_services"],
        participation_mode: "business",
      });
      expect(result.success).toBe(true);
    });

    it("rejects empty activities array", () => {
      const result = listingContextOnboardingSchema.safeParse({
        activities: [],
        participation_mode: "individual",
      });
      expect(result.success).toBe(false);
    });

    it("rejects more than 7 activities", () => {
      const result = listingContextOnboardingSchema.safeParse({
        activities: ["sell_produce", "sell_livestock", "sell_inputs", "offer_services", "sell_equipment", "buy_produce", "other", "sell_produce"],
        participation_mode: "individual",
      });
      expect(result.success).toBe(false);
    });

    it("rejects invalid activity in array", () => {
      const result = listingContextOnboardingSchema.safeParse({
        activities: ["invalid_activity"],
        participation_mode: "individual",
      });
      expect(result.success).toBe(false);
    });

    it("rejects missing participation_mode", () => {
      const result = listingContextOnboardingSchema.safeParse({
        activities: ["sell_produce"],
      });
      expect(result.success).toBe(false);
    });

    it("never accepts listing_id field", () => {
      const result = listingContextOnboardingSchema.safeParse({
        activities: ["sell_produce"],
        participation_mode: "individual",
        listing_id: "550e8400-e29b-41d4-a716-446655440000",
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).not.toHaveProperty("listing_id");
      }
    });
  });
});