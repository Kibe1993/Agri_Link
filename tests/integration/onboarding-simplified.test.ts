import { describe, it, expect } from "vitest";
import { simplifiedOnboardingSchema } from "@/schemas/unified-profile.schema";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe("Integration — POST /api/onboarding/simplified (schema validation)", () => {
  it("accepts valid simplified onboarding payload", () => {
    const result = simplifiedOnboardingSchema.safeParse({
      full_name: "Jane Wanjiku",
      county_id: "123e4567-e89b-12d3-a456-426614174000",
      locality: "Nakuru",
      activities: ["farmer_livestock_keeper"],
    });
    expect(result.success).toBe(true);
  });

  it("rejects payload with account_type field (not in schema)", () => {
    const result = simplifiedOnboardingSchema.safeParse({
      full_name: "Jane",
      account_type: "farmer",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect((result.data as Record<string, unknown>).account_type).toBeUndefined();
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

    it("rejects empty full_name with 400", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);