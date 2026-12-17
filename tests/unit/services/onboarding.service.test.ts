import { describe, it, expect } from "vitest";
import { getDashboardRoute } from "@/lib/routes";

describe("getDashboardRoute — unified profile redirect", () => {

  it("returns /profile/[username] for any username", () => {
    expect(getDashboardRoute("alice")).toBe("/profile/alice");
  });

  it("returns /profile/[username] regardless of capabilities", () => {
    expect(getDashboardRoute("bob", ["buyer"])).toBe("/profile/bob");
    expect(getDashboardRoute("bob", ["individual_seller"])).toBe("/profile/bob");
    expect(getDashboardRoute("bob", ["supplier"])).toBe("/profile/bob");
    expect(getDashboardRoute("bob", ["service_provider"])).toBe("/profile/bob");
    expect(getDashboardRoute("bob", ["institution_representative"])).toBe("/profile/bob");
  });

  it("returns /profile/[username] with empty capabilities", () => {
    expect(getDashboardRoute("charlie", [])).toBe("/profile/charlie");
  });
});