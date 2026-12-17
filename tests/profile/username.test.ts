import { describe, it, expect } from "vitest";
import { profileSettingsSchema } from "@/schemas/unified-profile.schema";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe("Username validation — schema-level (URL-safe)", () => {
  it("accepts lowercase alphanumeric with hyphens", () => {
    const valid = ["jane", "jane-wanjiku", "user123", "j-w-123", "a-b-c"];
    for (const username of valid) {
      const result = profileSettingsSchema.safeParse({ username });
      expect(result.success).toBe(true);
    }
  });

  it("rejects uppercase letters", () => {
    const result = profileSettingsSchema.safeParse({ username: "Jane" });
    expect(result.success).toBe(false);
  });

  it("rejects spaces", () => {
    const result = profileSettingsSchema.safeParse({ username: "jane wanjiku" });
    expect(result.success).toBe(false);
  });

  it("rejects special characters", () => {
    const result = profileSettingsSchema.safeParse({ username: "jane@wanjiku" });
    expect(result.success).toBe(false);
  });

  it("rejects under 3 characters", () => {
    const result = profileSettingsSchema.safeParse({ username: "ab" });
    expect(result.success).toBe(false);
  });

  it("rejects over 50 characters", () => {
    const result = profileSettingsSchema.safeParse({ username: "a".repeat(51) });
    expect(result.success).toBe(false);
  });

  it("accepts exactly 3 characters (boundary)", () => {
    const result = profileSettingsSchema.safeParse({ username: "abc" });
    expect(result.success).toBe(true);
  });

  it("accepts exactly 50 characters (boundary)", () => {
    const result = profileSettingsSchema.safeParse({ username: "a".repeat(50) });
    expect(result.success).toBe(true);
  });
});

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Username availability + immutability — DB-backed",
  () => {
    it("uniqueness enforced by DB unique index", async () => {
      expect.fail("Not implemented — requires local Supabase with seeded profile");
    });

    it("availability check returns available=true for unused username", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("availability check returns suggestions for taken username", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("immutability window (30 days) prevents username change within window", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("backfill from slugified full_name produces unique values", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);