import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("Triggers — updated_at", () => {
  it("UPDATE on recommendation_weight → updated_at changes", async () => {
    expect.fail("Not implemented — requires local Supabase + seeded recommendation_weight");
  });

  it("UPDATE on recommendation → updated_at changes", async () => {
    expect.fail("Not implemented — requires local Supabase + seeded recommendation");
  });

  it("UPDATE on saved_search → updated_at changes", async () => {
    expect.fail("Not implemented — requires local Supabase + seeded saved_search");
  });

  it("UPDATE on saved_search_match → updated_at changes", async () => {
    expect.fail("Not implemented — requires local Supabase + seeded saved_search_match");
  });

  it("UPDATE on behavioural_event → updated_at changes", async () => {
    expect.fail("Not implemented — requires local Supabase + seeded behavioural_event");
  });

  it("INSERT on each table → updated_at set automatically", async () => {
    expect.fail("Not implemented — requires local Supabase");
  });

  it("no duplicate triggers exist", async () => {
    expect.fail("Not implemented — requires local Supabase to query pg_trigger");
  });
});