import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("Behavioural Events — dual-write and decay", () => {
  it("recordListingView inserts both listing_view and behavioural_event", async () => {
    expect.fail("Not implemented — requires local Supabase");
  });

  it("addFavorite inserts both favourite and behavioural_event with is_explicit = true", async () => {
    expect.fail("Not implemented");
  });

  it("decay cron reduces decayed_weight on inferred events", async () => {
    expect.fail("Not implemented");
  });

  it("explicit events not decayed", async () => {
    expect.fail("Not implemented");
  });

  it("events older than retention purged", async () => {
    expect.fail("Not implemented");
  });

  it("RLS — buyer A cannot read buyer B's events", async () => {
    expect.fail("Not implemented");
  });
});