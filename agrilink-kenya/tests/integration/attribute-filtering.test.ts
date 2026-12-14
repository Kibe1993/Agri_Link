import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("Attribute Filtering — category-specific search", () => {
  it("search with category-specific attribute filters returns only matching listings", async () => {
    expect.fail("Not implemented — requires local Supabase + seeded data");
  });

  it("listings without the attribute value are excluded", async () => {
    expect.fail("Not implemented");
  });

  it("admin attribute deactivation preserves existing listing values", async () => {
    expect.fail("Not implemented");
  });
});