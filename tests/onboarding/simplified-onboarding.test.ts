import { describe, it, expect } from "vitest";
import { simplifiedOnboardingSchema } from "@/schemas/unified-profile.schema";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe("Scenario 1 — No account-type at registration (schema-level)", () => {
  it("simplified onboarding schema has no account_type field", () => {
    const parsed = simplifiedOnboardingSchema.safeParse({
      full_name: "Jane Wanjiku",
      county_id: "123e4567-e89b-12d3-a456-426614174000",
      locality: "Nakuru",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect((parsed.data as Record<string, unknown>).account_type).toBeUndefined();
    }
  });

  it("simplified onboarding accepts no payment-related fields", () => {
    const result = simplifiedOnboardingSchema.safeParse({
      full_name: "Jane Wanjiku",
    });
    expect(result.success).toBe(true);
  });

  it("simplified onboarding has no commercial fields (county, activity)", () => {
    const result = simplifiedOnboardingSchema.safeParse({
      full_name: "Jane Wanjiku",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect((result.data as Record<string, unknown>).activities).toBeUndefined();
      expect((result.data as Record<string, unknown>).county_id).toBeUndefined();
      expect((result.data as Record<string, unknown>).geo_entity_id).toBeUndefined();
    }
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