import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("POST /api/professional/profile", () => {
  it("valid body → 200/201 with updated profile", async () => {
    expect.fail("Not implemented — requires running dev server + authenticated session");
  });

  it("invalid body → 422 with validation errors", async () => {
    expect.fail("Not implemented — requires running dev server + authenticated session");
  });

  it("unauthenticated → 401", async () => {
    expect.fail("Not implemented — requires running dev server");
  });

  it("other user's profile → 403", async () => {
    expect.fail("Not implemented — requires running dev server + two test users");
  });
});