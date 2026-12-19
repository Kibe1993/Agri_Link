import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

// Spec §9 test 23: admin dashboard DB sync — getAdminListings reflects current DB state.
describe.skipIf(!SUPABASE_AVAILABLE)("admin dashboard DB sync", () => {
  it("test 23: getAdminListings returns fields matching DB rows (including null moderation_status)", async () => {
    expect.fail("Not implemented — requires local Supabase with seeded listing");
  });
});