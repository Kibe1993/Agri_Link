import { describe, it, expect } from "vitest";
import {
  simplifiedOnboardingSchema,
  listingContextOnboardingSchema,
  marketplaceActivitySchema,
  participationModeSchema,
} from "@/schemas/unified-profile.schema";

const validStage2Input = {
  first_name: "Richard",
  last_name: "Kibe",
  profile_image_url: "https://example.com/photo.jpg",
  phone_number: "0712345678",
  county_id: "550e8400-e29b-41d4-a716-446655440000",
};

const validStage3Input = {
  activities: ["sell_produce"],
  participation_mode: "individual" as const,
};

describe("Phase 11 — Onboarding Stage Separation", () => {
  describe("simplifiedOnboardingSchema (Stage 2) — mandatory photograph", () => {
    it("rejects submission without profile_image_url", () => {
      const { profile_image_url: _omit, ...withoutPhoto } = validStage2Input;
      const result = simplifiedOnboardingSchema.safeParse(withoutPhoto);
      expect(result.success).toBe(false);
    });

    it("rejects submission with empty profile_image_url", () => {
      const result = simplifiedOnboardingSchema.safeParse({
        ...validStage2Input,
        profile_image_url: "",
      });
      expect(result.success).toBe(false);
    });

    it("accepts valid submission with all required fields including photo", () => {
      const result = simplifiedOnboardingSchema.safeParse(validStage2Input);
      expect(result.success).toBe(true);
    });
  });

  describe("simplifiedOnboardingSchema (Stage 2) — required fields", () => {
    it("rejects submission without first_name", () => {
      const { first_name: _omit, ...withoutFirstName } = validStage2Input;
      const result = simplifiedOnboardingSchema.safeParse(withoutFirstName);
      expect(result.success).toBe(false);
    });

    it("rejects submission without last_name", () => {
      const { last_name: _omit, ...withoutLastName } = validStage2Input;
      const result = simplifiedOnboardingSchema.safeParse(withoutLastName);
      expect(result.success).toBe(false);
    });

    it("rejects submission without county_id", () => {
      const { county_id: _omit, ...withoutCounty } = validStage2Input;
      const result = simplifiedOnboardingSchema.safeParse(withoutCounty);
      expect(result.success).toBe(false);
    });

    it("rejects submission without phone_number", () => {
      const { phone_number: _omit, ...withoutPhone } = validStage2Input;
      const result = simplifiedOnboardingSchema.safeParse(withoutPhone);
      expect(result.success).toBe(false);
    });

    it("accepts optional fields when provided", () => {
      const result = simplifiedOnboardingSchema.safeParse({
        ...validStage2Input,
        display_name: "Rich Kibe",
        geo_entity_id: "660e8400-e29b-41d4-a716-446655440000",
        locality: "Nairobi",
        agricultural_operating_location: "Green Valley Farm",
        profile_description: "Farmer from Nairobi",
        whatsapp_number: "0712345678",
        alternative_contact_number: "0787654321",
        preferred_language: "en",
      });
      expect(result.success).toBe(true);
    });
  });

  describe("listingContextOnboardingSchema (Stage 3) — activities + participation_mode", () => {
    it("rejects empty activities array", () => {
      const result = listingContextOnboardingSchema.safeParse({
        activities: [],
        participation_mode: "individual",
      });
      expect(result.success).toBe(false);
    });

    it("accepts valid { activities: ['sell_produce'], participation_mode: 'individual' }", () => {
      const result = listingContextOnboardingSchema.safeParse(validStage3Input);
      expect(result.success).toBe(true);
    });

    it("accepts multiple activities with business participation mode", () => {
      const result = listingContextOnboardingSchema.safeParse({
        activities: ["sell_produce", "sell_livestock", "offer_services"],
        participation_mode: "business",
      });
      expect(result.success).toBe(true);
    });

    it("does not include county_id, geo_entity_id, or locality fields", () => {
      const result = listingContextOnboardingSchema.safeParse({
        ...validStage3Input,
        county_id: "550e8400-e29b-41d4-a716-446655440000",
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).not.toHaveProperty("county_id");
        expect(result.data).not.toHaveProperty("geo_entity_id");
        expect(result.data).not.toHaveProperty("locality");
      }
    });
  });

  describe("marketplaceActivitySchema — 7 marketplace activities", () => {
    it("accepts all 7 valid marketplace activities", () => {
      const valid = [
        "sell_produce",
        "sell_livestock",
        "sell_inputs",
        "offer_services",
        "sell_equipment",
        "buy_produce",
        "other",
      ];
      for (const activity of valid) {
        expect(marketplaceActivitySchema.safeParse(activity).success).toBe(true);
      }
    });

    it("rejects invalid activity value", () => {
      const result = marketplaceActivitySchema.safeParse("invalid_activity");
      expect(result.success).toBe(false);
    });
  });

  describe("participationModeSchema — individual vs business", () => {
    it("accepts 'individual'", () => {
      expect(participationModeSchema.safeParse("individual").success).toBe(true);
    });

    it("accepts 'business'", () => {
      expect(participationModeSchema.safeParse("business").success).toBe(true);
    });

    it("rejects invalid participation mode", () => {
      expect(participationModeSchema.safeParse("organisation").success).toBe(false);
    });
  });

  describe("State separation — profile_completed ≠ first_listing_onboarding_completed", () => {
    it("Stage 2 schema does not set first_listing_onboarding_completed", () => {
      const result = simplifiedOnboardingSchema.safeParse(validStage2Input);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).not.toHaveProperty("first_listing_onboarding_completed");
        expect(result.data).not.toHaveProperty("profile_completed");
      }
    });

    it("Stage 3 schema does not set profile_completed", () => {
      const result = listingContextOnboardingSchema.safeParse(validStage3Input);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).not.toHaveProperty("profile_completed");
        expect(result.data).not.toHaveProperty("first_listing_onboarding_completed");
      }
    });
  });
});