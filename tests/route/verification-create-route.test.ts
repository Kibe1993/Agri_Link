import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("POST /api/verification/create", () => {
  it("valid body → 201 with status='pending_review'", async () => {
    expect.fail("Not implemented — requires running dev server + authenticated session");
  });

  it("other user's profile → 403", async () => {
    expect.fail("Not implemented — requires running dev server + two test users");
  });

  it("existing pending submission → 409", async () => {
    expect.fail("Not implemented — requires running dev server + existing pending submission");
  });

  it("not auto-approved (status remains pending_review)", async () => {
    expect.fail("Not implemented — requires running dev server + authenticated session");
  });

  it("unauthenticated → 401", async () => {
    expect.fail("Not implemented — requires running dev server");
  });
});