import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("Saved Search Matching — Direction A + B", () => {
  it("Direction A — save search → immediate matches", async () => {
    expect.fail("Not implemented — requires local Supabase");
  });

  it("Direction B — publish listing → queue → drain → matches + notifications", async () => {
    expect.fail("Not implemented");
  });

  it("duplicate alert prevention", async () => {
    expect.fail("Not implemented");
  });

  it("expired listing doesn't trigger", async () => {
    expect.fail("Not implemented");
  });

  it("cron fallback drains queue", async () => {
    expect.fail("Not implemented");
  });
});