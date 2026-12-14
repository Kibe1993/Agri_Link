import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("Saved Search Service — creation and matching", () => {
  it("createSavedSearch stores search + returns immediate matches", async () => {
    expect.fail("Not implemented — requires local Supabase");
  });

  it("drainMatchQueue creates matches + notifications", async () => {
    expect.fail("Not implemented");
  });

  it("duplicate match → ON CONFLICT DO NOTHING", async () => {
    expect.fail("Not implemented");
  });

  it("notification preference respected", async () => {
    expect.fail("Not implemented");
  });

  it("max 50 saved searches enforced", async () => {
    expect.fail("Not implemented");
  });

  it("paused search doesn't trigger alerts", async () => {
    expect.fail("Not implemented");
  });
});