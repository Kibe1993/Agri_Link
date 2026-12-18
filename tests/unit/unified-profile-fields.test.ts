import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("unified-profile — field names and queries", () => {
  it("getPublicProfile('username') returns activities (non-empty for user with activity)", async () => {
    expect.fail("Not implemented — requires local Supabase + seeded profile with activity");
  });

  it("getPublicProfile uses profile.id (UUID) for activity query, not username", async () => {
    expect.fail("Not implemented — requires local Supabase + seeded profile");
  });

  it("getProfileOverview returns non-zero credits_remaining for user with credits", async () => {
    expect.fail("Not implemented — requires local Supabase + seeded profile with credits");
  });

  it("getProfileOverview uses 'package' column not 'plan_name'", async () => {
    expect.fail("Not implemented — requires local Supabase + seeded subscription");
  });

  it("getProfileOverview payment stats use status='successful' not 'success' or 'completed'", async () => {
    expect.fail("Not implemented — requires local Supabase + seeded successful payment");
  });
});