import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("Discovery Feed Service — composition and fallback", () => {
  it("feed returns items with truthful reasons", async () => {
    expect.fail("Not implemented — requires local Supabase");
  });

  it("new user → recent listings fallback", async () => {
    expect.fail("Not implemented");
  });

  it("existing user with saved-search matches → matches first", async () => {
    expect.fail("Not implemented");
  });

  it("no unrelated filler", async () => {
    expect.fail("Not implemented");
  });

  it("pagination works", async () => {
    expect.fail("Not implemented");
  });

  it("stale listings deprioritized", async () => {
    expect.fail("Not implemented");
  });
});