import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("Geo Filtering — location and radius search", () => {
  it("county filter returns all listings in county regardless of sub-level", async () => {
    expect.fail("Not implemented — requires local Supabase + seeded geo data");
  });

  it("constituency filter returns listings in constituency", async () => {
    expect.fail("Not implemented");
  });

  it("radius search includes cross-boundary listings", async () => {
    expect.fail("Not implemented");
  });

  it("nationwide search returns all counties", async () => {
    expect.fail("Not implemented");
  });

  it("seller coordinates not exposed in public API", async () => {
    expect.fail("Not implemented");
  });
});