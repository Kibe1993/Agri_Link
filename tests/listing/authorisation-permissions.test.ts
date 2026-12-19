import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

// Spec §9 tests 9–10: authorisation permission gates.
describe.skipIf(!SUPABASE_AVAILABLE)("authorise_publication — permissions", () => {
  it("test 9: unauthorised user cannot grant an exemption (403)", async () => {
    expect.fail("Not implemented — requires local Supabase with non-admin session");
  });

  it("test 10: moderator without admin:credits:bypass cannot grant financial exemption (403)", async () => {
    expect.fail("Not implemented — requires local Supabase with moderator session");
  });
});