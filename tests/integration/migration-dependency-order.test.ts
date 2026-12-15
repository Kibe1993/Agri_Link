import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("Migration Dependency Order — Corrections 5, 12", () => {
  it("all migrations 70–94 apply in numerical order without errors", async () => {
    expect.fail("Not implemented — requires local Supabase");
  });

  it("offering_family_enum (migration 73) exists before migrations 77, 78 use it", async () => {
    expect.fail("Not implemented");
  });

  it("current_profile_is_org_member helper (migration 75) exists before RLS policies", async () => {
    expect.fail("Not implemented");
  });

  it("verification_status_enum extension (migration 71) exists before migration 75", async () => {
    expect.fail("Not implemented");
  });

  it("organisation_type_enum (migration 72) exists before migration 75", async () => {
    expect.fail("Not implemented");
  });

  it("organisation tables (migration 75) exist before migration 76 (business_profile link)", async () => {
    expect.fail("Not implemented");
  });

  it("organisation tables (migration 75) exist before migration 77 (listing organisation_id)", async () => {
    expect.fail("Not implemented");
  });
});