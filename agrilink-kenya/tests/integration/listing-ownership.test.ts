import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("Listing Ownership — seller isolation", () => {
  it("seller A cannot read seller B's draft listings", async () => {
    expect.fail("Not implemented — requires two seeded seller accounts");
  });

  it("seller A cannot update seller B's listing", async () => {
    expect.fail("Not implemented");
  });

  it("seller A cannot delete seller B's listing image", async () => {
    expect.fail("Not implemented");
  });

  it("seller A cannot publish seller B's listing", async () => {
    expect.fail("Not implemented");
  });

  it("seller A cannot pause/reactivate seller B's listing", async () => {
    expect.fail("Not implemented");
  });

  it("seller A cannot mark seller B's listing as sold", async () => {
    expect.fail("Not implemented");
  });

  it("seller A cannot renew seller B's listing", async () => {
    expect.fail("Not implemented");
  });

  it("seller A cannot confirm availability for seller B's listing", async () => {
    expect.fail("Not implemented");
  });

  it("owner can perform all lifecycle transitions on own listing", async () => {
    expect.fail("Not implemented");
  });

  it("service-role can transition status on any listing (publication path)", async () => {
    expect.fail("Not implemented");
  });
});