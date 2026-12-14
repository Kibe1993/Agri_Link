import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("NL Search Service — rule-based parser", () => {
  it("category dictionary lookup: piglets → pigs, maize → maize, sprayers → sprayers", async () => {
    expect.fail("Not implemented — requires local Supabase + seeded data");
  });

  it("geo dictionary lookup: Mathira → locality, Nakuru → county", async () => {
    expect.fail("Not implemented");
  });

  it("numeric extraction: five → 5, two to three months → age range, 5000-8000 → price range", async () => {
    expect.fail("Not implemented");
  });

  it("intent classification: preferably → preference, only → hard constraint", async () => {
    expect.fail("Not implemented");
  });

  it("fallback when confidence < threshold", async () => {
    expect.fail("Not implemented");
  });

  it("ambiguity when multiple locations match", async () => {
    expect.fail("Not implemented");
  });

  it("phrase treated as text (no injection)", async () => {
    expect.fail("Not implemented");
  });

  it("pure function (no side effects)", async () => {
    expect.fail("Not implemented");
  });
});