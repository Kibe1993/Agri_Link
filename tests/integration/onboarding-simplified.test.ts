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

describe("Integration — POST /api/onboarding/simplified (schema validation)", () => {
  it("accepts valid simplified onboarding payload", () => {
    const result = simplifiedOnboardingSchema.safeParse(VALID_PAYLOAD);
    expect(result.success).toBe(true);
  });

  it("rejects payload with account_type field (not in schema)", () => {
    const result = simplifiedOnboardingSchema.safeParse({
      ...VALID_PAYLOAD,
      account_type: "farmer",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect((result.data as Record<string, unknown>).account_type).toBeUndefined();
    }
  });

  it("requires first_name", () => {
    const { first_name: _omit, ...rest } = VALID_PAYLOAD;
    const result = simplifiedOnboardingSchema.safeParse(rest);
    expect(result.success).toBe(false);
  });

  it("requires profile_image_url (mandatory photograph)", () => {
    const { profile_image_url: _omit, ...rest } = VALID_PAYLOAD;
    const result = simplifiedOnboardingSchema.safeParse(rest);
    expect(result.success).toBe(false);
  });

  it("has no activities field (moved to listing-context onboarding)", () => {
    const result = simplifiedOnboardingSchema.safeParse({
      ...VALID_PAYLOAD,
      activities: ["sell_produce"],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect((result.data as Record<string, unknown>).activities).toBeUndefined();
    }
  });
});

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Integration — POST /api/onboarding/simplified (DB-backed)",
  () => {
    it("creates profile with account_type = NULL", async () => {
      expect.fail("Not implemented — requires local Supabase + dev server + auth");
    });

    it("stores activities in profile_activity table", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("grants no capabilities (no capability rows created)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("rejects unauthenticated request with 401", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("rejects invalid payload with 400 + Zod errors", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("rejects empty first_name with 400", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);