import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("Organisation Membership — integration lifecycle and RLS", () => {
  it("full lifecycle: invite → accept → manage → remove → access revoked", async () => {
    expect.fail("Not implemented — requires local Supabase");
  });

  it("RLS: non-member cannot SELECT private organisation fields", async () => {
    expect.fail("Not implemented");
  });

  it("RLS: member can SELECT organisation", async () => {
    expect.fail("Not implemented");
  });

  it("RLS: non-admin cannot UPDATE organisation", async () => {
    expect.fail("Not implemented");
  });

  it("RLS: public can SELECT active organisations", async () => {
    expect.fail("Not implemented");
  });

  it("RLS on organisation_member: non-member cannot see memberships", async () => {
    expect.fail("Not implemented");
  });

  it("RLS on organisation_member: only owner/admin can manage", async () => {
    expect.fail("Not implemented");
  });
});