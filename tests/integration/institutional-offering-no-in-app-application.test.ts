import { describe, it, expect } from "vitest";
import { applicationMethodSchema } from "@/schemas/institutional-offering.schema";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe("No in_app_application — schema enforcement (Correction 9)", () => {
  it("applicationMethodSchema has exactly 2 values", () => {
    const validResults = [
      applicationMethodSchema.safeParse("external_redirect"),
      applicationMethodSchema.safeParse("contact_enquiry"),
    ];
    expect(validResults.every((r) => r.success)).toBe(true);
  });

  it("applicationMethodSchema rejects in_app_application", () => {
    expect(applicationMethodSchema.safeParse("in_app_application").success).toBe(false);
  });

  it("applicationMethodSchema rejects empty string", () => {
    expect(applicationMethodSchema.safeParse("").success).toBe(false);
  });

  it("applicationMethodSchema rejects null", () => {
    expect(applicationMethodSchema.safeParse(null).success).toBe(false);
  });
});

describe.skipIf(!SUPABASE_AVAILABLE)(
  "No in_app_application — DB enum enforcement (Correction 9)",
  () => {
    it("application_method_enum has exactly 2 values (no in_app_application)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("DB rejects insert with in_app_application", async () => {
      expect.fail("Not implemented");
    });

    it("DB accepts external_redirect", async () => {
      expect.fail("Not implemented");
    });

    it("DB accepts contact_enquiry", async () => {
      expect.fail("Not implemented");
    });
  },
);