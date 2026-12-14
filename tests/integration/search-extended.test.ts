import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("Search Extended — attributes + radius + preferences + NL", () => {
  it("search with category-specific attributes returns only matching listings", async () => {
    expect.fail("Not implemented — requires local Supabase + seeded data");
  });

  it("search with radius returns listings within distance including cross-boundary", async () => {
    expect.fail("Not implemented");
  });

  it("search with preferences influences ranking without excluding", async () => {
    expect.fail("Not implemented");
  });

  it("hard constraint never overridden by preference", async () => {
    expect.fail("Not implemented");
  });

  it("NL search → interpreted filters → confirm → search returns correct results", async () => {
    expect.fail("Not implemented");
  });
});