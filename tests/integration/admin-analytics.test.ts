import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("Admin Analytics — real data and authorization", () => {
  it("saved-search analytics returns real data (not placeholders)", async () => {
    expect.fail("Not implemented — requires local Supabase");
  });

  it("recommendation analytics returns real data", async () => {
    expect.fail("Not implemented");
  });

  it("audit trail includes all discovery config changes", async () => {
    expect.fail("Not implemented");
  });

  it("non-admin → 403 for all analytics routes", async () => {
    expect.fail("Not implemented");
  });
});