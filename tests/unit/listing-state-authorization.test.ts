import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("listing-state — authorization", () => {
  it("non-admin role holder attempting other's listing transition → 403", async () => {
    expect.fail("Not implemented — requires local Supabase + two test users");
  });

  it("owner can transition own listing → success", async () => {
    expect.fail("Not implemented — requires local Supabase + test user with own listing");
  });

  it("admin can transition any listing → success", async () => {
    expect.fail("Not implemented — requires local Supabase + admin user + any listing");
  });

  it("null role (unauthenticated) → 401", async () => {
    expect.fail("Not implemented — requires local Supabase");
  });
});