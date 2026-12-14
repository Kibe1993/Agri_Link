import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("Geo Service — hierarchy and search", () => {
  it("getGeoHierarchy returns tree by parent", async () => {
    expect.fail("Not implemented — requires local Supabase + seeded geo data");
  });

  it("searchGeoEntities matches name and alias", async () => {
    expect.fail("Not implemented");
  });

  it("getGeoEntityBySlug returns entity", async () => {
    expect.fail("Not implemented");
  });

  it("admin write functions enforce permission", async () => {
    expect.fail("Not implemented");
  });
});