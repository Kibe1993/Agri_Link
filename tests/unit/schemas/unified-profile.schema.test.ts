import { describe, it, expect } from "vitest";
import {
  activityLabelSchema,
  postingActivitySchema,
  simplifiedOnboardingSchema,
  listingContextOnboardingSchema,
  profileSettingsSchema,
  createBracketSchema,
  setBracketTokenRateSchema,
  createCategoryMappingSchema,
} from "@/schemas/unified-profile.schema";

describe("activityLabelSchema — 8 activity labels", () => {
  it("accepts all 8 valid activity labels", () => {
    const valid = [
      "farmer_livestock_keeper",
      "produce_trader",
      "input_supplier",
      "equipment_dealer",
      "service_provider",
      "cooperative_sacco",
      "agricultural_institution",
      "other",
    ];
    for (const label of valid) {
      expect(activityLabelSchema.safeParse(label).success).toBe(true);
    }
  });

  it("rejects invalid activity label", () => {
    expect(activityLabelSchema.safeParse("invalid_activity").success).toBe(false);
  });
});

describe("postingActivitySchema — 8 posting activities", () => {
  it("accepts all 8 valid posting activities", () => {
    const valid = [
      "sell_produce",
      "sell_livestock",
      "advertise_inputs",
      "advertise_equipment",
      "offer_service",
      "publish_institutional_offering",
      "start_discussion",
      "other",
    ];
    for (const activity of valid) {
      expect(postingActivitySchema.safeParse(activity).success).toBe(true);
    }
  });

  it("rejects invalid posting activity", () => {
    expect(postingActivitySchema.safeParse("sell_cars").success).toBe(false);
  });
});

describe("simplifiedOnboardingSchema — validation", () => {
  it("accepts minimal valid onboarding (name only)", () => {
    const result = simplifiedOnboardingSchema.safeParse({
      full_name: "Jane Wanjiku",
    });
    expect(result.success).toBe(true);
  });

  it("accepts full onboarding with all fields", () => {
    const result = simplifiedOnboardingSchema.safeParse({
      full_name: "Jane Wanjiku",
      profile_image_url: "https://example.com/avatar.png",
      phone_number: "+254700000000",
      locality: "Nakuru",
      profile_description: "Small-scale maize farmer",
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty full_name", () => {
    const result = simplifiedOnboardingSchema.safeParse({ full_name: "" });
    expect(result.success).toBe(false);
  });

  it("rejects full_name over 200 chars", () => {
    const result = simplifiedOnboardingSchema.safeParse({
      full_name: "a".repeat(201),
    });
    expect(result.success).toBe(false);
  });

  it("rejects profile_description over 2000 chars", () => {
    const result = simplifiedOnboardingSchema.safeParse({
      full_name: "Jane",
      profile_description: "a".repeat(2001),
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid URL for profile_image_url", () => {
    const result = simplifiedOnboardingSchema.safeParse({
      full_name: "Jane",
      profile_image_url: "not-a-url",
    });
    expect(result.success).toBe(false);
  });

  it("has no county_id, geo_entity_id, or activities fields", () => {
    const result = simplifiedOnboardingSchema.safeParse({
      full_name: "Jane",
      county_id: "not-a-uuid",
      geo_entity_id: "not-a-uuid",
      activities: ["invalid"],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect((result.data as Record<string, unknown>).county_id).toBeUndefined();
      expect((result.data as Record<string, unknown>).geo_entity_id).toBeUndefined();
      expect((result.data as Record<string, unknown>).activities).toBeUndefined();
    }
  });
});

describe("listingContextOnboardingSchema — validation", () => {
  it("accepts valid commercial context", () => {
    const result = listingContextOnboardingSchema.safeParse({
      county_id: "123e4567-e89b-12d3-a456-426614174000",
      activities: ["farmer_livestock_keeper"],
    });
    expect(result.success).toBe(true);
  });

  it("rejects missing county_id", () => {
    const result = listingContextOnboardingSchema.safeParse({
      activities: ["farmer_livestock_keeper"],
    });
    expect(result.success).toBe(false);
  });

  it("rejects missing activities", () => {
    const result = listingContextOnboardingSchema.safeParse({
      county_id: "123e4567-e89b-12d3-a456-426614174000",
    });
    expect(result.success).toBe(false);
  });

  it("rejects empty activities array", () => {
    const result = listingContextOnboardingSchema.safeParse({
      county_id: "123e4567-e89b-12d3-a456-426614174000",
      activities: [],
    });
    expect(result.success).toBe(false);
  });

  it("rejects more than 8 activities", () => {
    const result = listingContextOnboardingSchema.safeParse({
      county_id: "123e4567-e89b-12d3-a456-426614174000",
      activities: Array(9).fill("other"),
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid activity in array", () => {
    const result = listingContextOnboardingSchema.safeParse({
      county_id: "123e4567-e89b-12d3-a456-426614174000",
      activities: ["invalid_activity"],
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid UUID for county_id", () => {
    const result = listingContextOnboardingSchema.safeParse({
      county_id: "not-a-uuid",
      activities: ["farmer_livestock_keeper"],
    });
    expect(result.success).toBe(false);
  });
});

describe("profileSettingsSchema — validation", () => {
  it("accepts empty object (all optional)", () => {
    expect(profileSettingsSchema.safeParse({}).success).toBe(true);
  });

  it("accepts valid username (lowercase alphanumeric with hyphens)", () => {
    const result = profileSettingsSchema.safeParse({ username: "jane-wanjiku" });
    expect(result.success).toBe(true);
  });

  it("rejects username with uppercase", () => {
    const result = profileSettingsSchema.safeParse({ username: "JaneWanjiku" });
    expect(result.success).toBe(false);
  });

  it("rejects username with spaces", () => {
    const result = profileSettingsSchema.safeParse({ username: "jane wanjiku" });
    expect(result.success).toBe(false);
  });

  it("rejects username under 3 chars", () => {
    const result = profileSettingsSchema.safeParse({ username: "ab" });
    expect(result.success).toBe(false);
  });

  it("rejects username over 50 chars", () => {
    const result = profileSettingsSchema.safeParse({ username: "a".repeat(51) });
    expect(result.success).toBe(false);
  });

  it("rejects invalid email", () => {
    const result = profileSettingsSchema.safeParse({ email: "not-an-email" });
    expect(result.success).toBe(false);
  });
});

describe("createBracketSchema — validation", () => {
  it("accepts valid bracket with all 4 names", () => {
    const names = ["farmer_producer", "supplier_dealer", "service_provider", "institution_financial"];
    for (const name of names) {
      const result = createBracketSchema.safeParse({
        name,
        display_name: "Test Bracket",
      });
      expect(result.success).toBe(true);
    }
  });

  it("rejects invalid bracket name", () => {
    const result = createBracketSchema.safeParse({
      name: "invalid_bracket",
      display_name: "Test",
    });
    expect(result.success).toBe(false);
  });

  it("rejects empty display_name", () => {
    const result = createBracketSchema.safeParse({
      name: "farmer_producer",
      display_name: "",
    });
    expect(result.success).toBe(false);
  });
});

describe("setBracketTokenRateSchema — validation", () => {
  it("accepts valid token rate", () => {
    const result = setBracketTokenRateSchema.safeParse({
      bracket_id: "123e4567-e89b-12d3-a456-426614174000",
      activity: "sell_produce",
      token_rate: 50,
    });
    expect(result.success).toBe(true);
  });

  it("defaults currency to KES", () => {
    const parsed = setBracketTokenRateSchema.parse({
      bracket_id: "123e4567-e89b-12d3-a456-426614174000",
      activity: "sell_produce",
      token_rate: 50,
    });
    expect(parsed.currency).toBe("KES");
  });

  it("rejects negative token_rate", () => {
    const result = setBracketTokenRateSchema.safeParse({
      bracket_id: "123e4567-e89b-12d3-a456-426614174000",
      activity: "sell_produce",
      token_rate: -1,
    });
    expect(result.success).toBe(false);
  });

  it("rejects token_rate over 100000", () => {
    const result = setBracketTokenRateSchema.safeParse({
      bracket_id: "123e4567-e89b-12d3-a456-426614174000",
      activity: "sell_produce",
      token_rate: 100001,
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid UUID for bracket_id", () => {
    const result = setBracketTokenRateSchema.safeParse({
      bracket_id: "not-a-uuid",
      activity: "sell_produce",
      token_rate: 50,
    });
    expect(result.success).toBe(false);
  });
});

describe("createCategoryMappingSchema — validation", () => {
  it("accepts valid category mapping", () => {
    const result = createCategoryMappingSchema.safeParse({
      category_id: "123e4567-e89b-12d3-a456-426614174000",
      bracket_id: "223e4567-e89b-12d3-a456-426614174000",
      activity: "sell_produce",
    });
    expect(result.success).toBe(true);
  });

  it("rejects missing category_id", () => {
    const result = createCategoryMappingSchema.safeParse({
      bracket_id: "223e4567-e89b-12d3-a456-426614174000",
      activity: "sell_produce",
    });
    expect(result.success).toBe(false);
  });
});