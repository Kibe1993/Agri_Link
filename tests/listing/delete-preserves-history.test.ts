import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

// Spec §9 test 21: soft-delete preserves payment and credit history.
describe.skipIf(!SUPABASE_AVAILABLE)("delete preserves history", () => {
  it("test 21: soft-deleting a listing preserves its payment and credit_transaction rows", async () => {
    expect.fail("Not implemented — requires local Supabase with seeded listing + payment + credit_transaction");
  });
});