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
  const validInput = {
    first_name: "Jane",
    last_name: "Wanjiku",
    profile_image_url: "https://example.com/avatar.png",
    phone_number: "+254700000000",
    county_id: "123e4567-e89b-12d3-a456-426614174000",
  };

  it("accepts valid onboarding with all required fields", () => {
    const result = simplifiedOnboardingSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it("accepts full onboarding with all optional fields", () => {
    const result = simplifiedOnboardingSchema.safeParse({
      ...validInput,
      display_name: "Jane Wanjiku",
      geo_entity_id: "223e4567-e89b-12d3-a456-426614174000",
      locality: "Nakuru",
      agricultural_operating_location: "Green Valley Farm",
      profile_description: "Small-scale maize farmer",
      whatsapp_number: "+254700000001",
      alternative_contact_number: "+254700000002",
      preferred_language: "en",
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty first_name", () => {
    const result = simplifiedOnboardingSchema.safeParse({ ...validInput, first_name: "" });
    expect(result.success).toBe(false);
  });

  it("rejects missing profile_image_url (mandatory photograph)", () => {
    const { profile_image_url: _omit, ...withoutPhoto } = validInput;
    const result = simplifiedOnboardingSchema.safeParse(withoutPhoto);
    expect(result.success).toBe(false);
  });

  it("rejects missing county_id", () => {
    const { county_id: _omit, ...withoutCounty } = validInput;
    const result = simplifiedOnboardingSchema.safeParse(withoutCounty);
    expect(result.success).toBe(false);
  });

  it("rejects missing phone_number", () => {
    const { phone_number: _omit, ...withoutPhone } = validInput;
    const result = simplifiedOnboardingSchema.safeParse(withoutPhone);
    expect(result.success).toBe(false);
  });

  it("rejects profile_description over 2000 chars", () => {
    const result = simplifiedOnboardingSchema.safeParse({
      ...validInput,
      profile_description: "a".repeat(2001),
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid URL for profile_image_url", () => {
    const result = simplifiedOnboardingSchema.safeParse({
      ...validInput,
      profile_image_url: "not-a-url",
    });
    expect(result.success).toBe(false);
  });

  it("has no account_type or capabilities fields (no listing questions)", () => {
    const result = simplifiedOnboardingSchema.safeParse({
      ...validInput,
      account_type: "individual",
      capabilities: ["buyer"],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect((result.data as Record<string, unknown>).account_type).toBeUndefined();
      expect((result.data as Record<string, unknown>).capabilities).toBeUndefined();
    }
  });
});

describe("listingContextOnboardingSchema — validation", () => {
  it("accepts valid commercial context", () => {
    const result = listingContextOnboardingSchema.safeParse({
      activities: ["sell_produce"],
      participation_mode: "individual",
    });
    expect(result.success).toBe(true);
  });

  it("rejects missing activities", () => {
    const result = listingContextOnboardingSchema.safeParse({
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

  it("rejects empty activities array", () => {
    const result = listingContextOnboardingSchema.safeParse({
      activities: [],
      participation_mode: "individual",
    });
    expect(result.success).toBe(false);
  });

  it("rejects more than 7 activities", () => {
    const result = listingContextOnboardingSchema.safeParse({
      activities: Array(8).fill("other"),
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

  it("rejects invalid participation_mode", () => {
    const result = listingContextOnboardingSchema.safeParse({
      activities: ["sell_produce"],
      participation_mode: "organisation",
    });
    expect(result.success).toBe(false);
  });

  it("does not include county_id, geo_entity_id, or locality fields", () => {
    const result = listingContextOnboardingSchema.safeParse({
      activities: ["sell_produce"],
      participation_mode: "individual",
      county_id: "123e4567-e89b-12d3-a456-426614174000",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect((result.data as Record<string, unknown>).county_id).toBeUndefined();
      expect((result.data as Record<string, unknown>).geo_entity_id).toBeUndefined();
      expect((result.data as Record<string, unknown>).locality).toBeUndefined();
    }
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