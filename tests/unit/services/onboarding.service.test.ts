import { describe, it, expect } from "vitest";
import { getDashboardRoute } from "@/lib/routes";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe("getDashboardRoute — capability-aware redirect", () => {
  it("buyer-only → /dashboard/buyer", () => {
    expect(getDashboardRoute(["buyer"])).toBe("/dashboard/buyer");
  });

  it("individual_seller → /dashboard/seller", () => {
    expect(getDashboardRoute(["individual_seller"])).toBe("/dashboard/seller");
  });

  it("business_seller → /dashboard/seller", () => {
    expect(getDashboardRoute(["business_seller"])).toBe("/dashboard/seller");
  });

  it("supplier → /dashboard/supplier", () => {
    expect(getDashboardRoute(["supplier"])).toBe("/dashboard/supplier");
  });

  it("service_provider → /dashboard/professional", () => {
    expect(getDashboardRoute(["service_provider"])).toBe("/dashboard/professional");
  });

  it("institution_representative → /dashboard/institution", () => {
    expect(getDashboardRoute(["institution_representative"])).toBe("/dashboard/institution");
  });

  it("organisation_administrator → /dashboard/institution", () => {
    expect(getDashboardRoute(["organisation_administrator"])).toBe("/dashboard/institution");
  });

  it("multiple capabilities → prioritises most active (institution > professional > supplier > seller > buyer)", () => {
    expect(getDashboardRoute(["buyer", "individual_seller"])).toBe("/dashboard/seller");
    expect(getDashboardRoute(["buyer", "supplier"])).toBe("/dashboard/supplier");
    expect(getDashboardRoute(["buyer", "service_provider"])).toBe("/dashboard/professional");
    expect(getDashboardRoute(["buyer", "institution_representative"])).toBe("/dashboard/institution");
  });

  it("empty capabilities → /dashboard/buyer (safest default)", () => {
    expect(getDashboardRoute([])).toBe("/dashboard/buyer");
  });

  it("buyer + seller preserves seller redirect (P4-R5 regression)", () => {
    expect(getDashboardRoute(["buyer", "individual_seller"])).toBe("/dashboard/seller");
  });
});

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Onboarding Service — progressive onboarding (P4-R2, P4-R3, P4-R6)",
  () => {
    it("completeProgressiveOnboarding sets onboarding_completed and capabilities", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("addCapabilityOnboarding only adds, never removes existing capabilities (P4-R3)", async () => {
      expect.fail("Not implemented");
    });

    it("verification is separate from registration (P4-R6)", async () => {
      expect.fail("Not implemented");
    });

    it("existing farmer/buyer onboarding still works (P4-R5 regression)", async () => {
      expect.fail("Not implemented");
    });
  },
);