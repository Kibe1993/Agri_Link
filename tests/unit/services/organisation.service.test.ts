import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("Organisation Service — CRUD and ownership", () => {
  it("createOrganisation → creator becomes owner", async () => {
    expect.fail("Not implemented — requires local Supabase");
  });

  it("non-member cannot update organisation (403)", async () => {
    expect.fail("Not implemented");
  });

  it("owner can update organisation", async () => {
    expect.fail("Not implemented");
  });

  it("administrator can update organisation", async () => {
    expect.fail("Not implemented");
  });

  it("upgradeBusinessProfileToOrganisation preserves existing business_profile", async () => {
    expect.fail("Not implemented");
  });

  it("slug uniqueness enforced (409 on duplicate)", async () => {
    expect.fail("Not implemented");
  });

  it("deleteOrganisation sets status to dissolved (soft delete)", async () => {
    expect.fail("Not implemented");
  });

  it("listOrganisations filters by organisation_type", async () => {
    expect.fail("Not implemented");
  });
});