import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

// Spec §9 tests 13, 16: publication path consolidation.
describe.skipIf(!SUPABASE_AVAILABLE)("publication consolidation", () => {
  it("test 13: user cannot bypass authorisation through transition_listing_status (draft → active rejected)", async () => {
    expect.fail("Not implemented — requires local Supabase with migration 165 applied");
  });

  it("test 16: no routine admin approval required after valid authorisation (no pending_review state entered)", async () => {
    expect.fail("Not implemented — requires local Supabase");
  });
});