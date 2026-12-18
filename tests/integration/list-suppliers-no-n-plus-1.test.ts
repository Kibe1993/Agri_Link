import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("listSuppliers — N+1 elimination", () => {
  it("listSuppliers(limit=20) issues ≤ 3 DB queries regardless of supplier count", async () => {
    expect.fail("Not implemented — requires local Supabase + seeded suppliers with listings");
  });

  it("response shape unchanged (id, business_name, listing_count, etc.)", async () => {
    expect.fail("Not implemented — requires local Supabase + seeded suppliers");
  });

  it("listing_count matches actual active listings per supplier", async () => {
    expect.fail("Not implemented — requires local Supabase + seeded suppliers with known listing counts");
  });
});