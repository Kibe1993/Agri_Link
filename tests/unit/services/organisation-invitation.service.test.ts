import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("Organisation Invitation Service — Correction 7 security", () => {
  it("createInvitation stores token_hash (SHA-256), not plaintext token", async () => {
    expect.fail("Not implemented — requires local Supabase");
  });

  it("acceptInvitation looks up by token_hash, not plaintext", async () => {
    expect.fail("Not implemented");
  });

  it("expired invitation cannot be accepted (expires_at < now)", async () => {
    expect.fail("Not implemented");
  });

  it("single-use: accepted invitation cannot be reused", async () => {
    expect.fail("Not implemented");
  });

  it("admin cannot invite a member with equal or higher role", async () => {
    expect.fail("Not implemented");
  });

  it("non-admin/non-member cannot create invitation", async () => {
    expect.fail("Not implemented");
  });

  it("invitee_profile_id mismatch → rejected", async () => {
    expect.fail("Not implemented");
  });

  it("invitee_email mismatch → rejected", async () => {
    expect.fail("Not implemented");
  });

  it("cancelInvitation sets status to cancelled", async () => {
    expect.fail("Not implemented");
  });

  it("expireInvitations bulk-expires past-due pending invitations", async () => {
    expect.fail("Not implemented");
  });
});