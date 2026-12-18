import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("POST /api/service-enquiry", () => {
  it("valid body → 201 with enquiry created", async () => {
    expect.fail("Not implemented — requires running dev server + authenticated session");
  });

  it("nonexistent service offering → 404", async () => {
    expect.fail("Not implemented — requires running dev server + authenticated session");
  });

  it("private provider fields NOT in response", async () => {
    expect.fail("Not implemented — requires running dev server + authenticated session");
  });

  it("unauthenticated → 401", async () => {
    expect.fail("Not implemented — requires running dev server");
  });
});