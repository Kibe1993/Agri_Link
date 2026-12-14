import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("Behavioural Service — recordEvent and personalization signals", () => {
  it("recordEvent does not throw on DB error (non-blocking)", async () => {
    expect.fail("Not implemented — requires local Supabase");
  });

  it("recordEvent uses session identity, not client-supplied user ID", async () => {
    expect.fail("Not implemented");
  });

  it("getPersonalizationSignals returns category affinities with decayed weights", async () => {
    expect.fail("Not implemented");
  });

  it("explicit events have fixed high weight", async () => {
    expect.fail("Not implemented");
  });

  it("inferred events decay", async () => {
    expect.fail("Not implemented");
  });

  it("negative listings included in signals", async () => {
    expect.fail("Not implemented");
  });

  it("applyBehaviouralDecay calls RPC", async () => {
    expect.fail("Not implemented");
  });
});