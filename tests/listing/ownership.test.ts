import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

// Spec §9 tests 17–20: owner edit/delete and ownership enforcement.
describe.skipIf(!SUPABASE_AVAILABLE)("owner edit/delete and ownership", () => {
  it("test 17: owner can edit own listing and changes persist", async () => {
    expect.fail("Not implemented — requires local dev server + Supabase");
  });

  it("test 18: non-owner cannot edit another user's listing (PATCH returns 403)", async () => {
    expect.fail("Not implemented — requires local Supabase with two profiles");
  });

  it("test 19: edit cannot un-publish or un-sell (status change rejected with 422)", async () => {
    expect.fail("Not implemented — requires local Supabase");
  });

  it("test 20: owner can delete own listing (soft-delete, deleted_at set)", async () => {
    expect.fail("Not implemented — requires local dev server + Supabase");
  });
});