import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

// Spec §9 test 6: duplicate payment callback cannot allocate or authorise twice.
describe.skipIf(!SUPABASE_AVAILABLE)("payment idempotency — single authorisation", () => {
  it("test 6: duplicate callback results in exactly one authorise_publication call", async () => {
    expect.fail("Not implemented — requires local Supabase with migration 163 applied");
  });
});