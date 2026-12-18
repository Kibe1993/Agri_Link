import { describe, it, expect } from "vitest";
import { simplifiedOnboardingSchema } from "@/schemas/unified-profile.schema";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

const VALID_PAYLOAD = {
  first_name: "Jane",
  last_name: "Wanjiku",
  profile_image_url: "https://res.cloudinary.com/demo/image/upload/v123/profile.jpg",
  phone_number: "254712345678",
  county_id: "123e4567-e89b-12d3-a456-426614174000",
};

describe("Scenario 1 — No account-type at registration (schema-level)", () => {
  it("simplified onboarding schema has no account_type field", () => {
    const parsed = simplifiedOnboardingSchema.safeParse({
      ...VALID_PAYLOAD,
      account_type: "farmer",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect((parsed.data as Record<string, unknown>).account_type).toBeUndefined();
    }
  });

  it("simplified onboarding accepts no payment-related fields", () => {
    const result = simplifiedOnboardingSchema.safeParse(VALID_PAYLOAD);
    expect(result.success).toBe(true);
    if (result.success) {
      expect((result.data as Record<string, unknown>).payment_status).toBeUndefined();
      expect((result.data as Record<string, unknown>).listing_status).toBeUndefined();
      expect((result.data as Record<string, unknown>).credit_balance).toBeUndefined();
    }
  });

  it("simplified onboarding has no commercial activity fields", () => {
    const result = simplifiedOnboardingSchema.safeParse({
      ...VALID_PAYLOAD,
      activities: ["sell_produce"],
      participation_mode: "individual",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect((result.data as Record<string, unknown>).activities).toBeUndefined();
      expect((result.data as Record<string, unknown>).participation_mode).toBeUndefined();
    }
  });

  it("simplified onboarding requires mandatory profile photograph", () => {
    const { profile_image_url: _omit, ...rest } = VALID_PAYLOAD;
    const result = simplifiedOnboardingSchema.safeParse(rest);
    expect(result.success).toBe(false);
  });

  it("simplified onboarding requires first_name and last_name", () => {
    const { first_name: _omit, ...rest } = VALID_PAYLOAD;
    const result = simplifiedOnboardingSchema.safeParse(rest);
    expect(result.success).toBe(false);
  });
});

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Scenario 1 — No account-type at registration (DB-backed)",
  () => {
    it("creates profile with account_type = NULL after simplified onboarding", async () => {
      expect.fail("Not implemented — requires local Supabase + Clerk test user");
    });

    it("grants no capabilities after simplified onboarding", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("triggers no payment during simplified onboarding", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("stores selected activities in profile_activity table", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);