import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("Organisation Member Service — role hierarchy and lifecycle", () => {
  it("addMember adds a new member with specified role", async () => {
    expect.fail("Not implemented — requires local Supabase");
  });

  it("admin cannot add a member with equal or higher role", async () => {
    expect.fail("Not implemented");
  });

  it("cannot add owner directly (must use transferOwnership)", async () => {
    expect.fail("Not implemented");
  });

  it("updateMemberRole changes member role", async () => {
    expect.fail("Not implemented");
  });

  it("cannot change owner role (must use transferOwnership)", async () => {
    expect.fail("Not implemented");
  });

  it("removeMember revokes access (status → removed)", async () => {
    expect.fail("Not implemented");
  });

  it("self-removal works for non-owner", async () => {
    expect.fail("Not implemented");
  });

  it("owner cannot leave (must transfer ownership first)", async () => {
    expect.fail("Not implemented");
  });

  it("transferOwnership: old owner → administrator, new member → owner", async () => {
    expect.fail("Not implemented");
  });

  it("only current owner can transfer ownership", async () => {
    expect.fail("Not implemented");
  });

  it("listMembers returns only active members", async () => {
    expect.fail("Not implemented");
  });
});