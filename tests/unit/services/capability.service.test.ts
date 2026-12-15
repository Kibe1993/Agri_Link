import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("Capability Service — diff-based upsert, no wipe", () => {
  it("user with buyer capability adds individual_seller → both present", async () => {
    expect.fail("Not implemented — requires local Supabase");
  });

  it("user with buyer + individual_seller adds supplier → all three present", async () => {
    expect.fail("Not implemented");
  });

  it("user with buyer + individual_seller deselects buyer → only individual_seller remains", async () => {
    expect.fail("Not implemented");
  });

  it("user submits same capabilities → no change (idempotent)", async () => {
    expect.fail("Not implemented");
  });

  it("new enum values (supplier, institution_representative, organisation_administrator) accepted", async () => {
    expect.fail("Not implemented");
  });

  it("completeOnboarding does not wipe existing capabilities (diff-based upsert)", async () => {
    expect.fail("Not implemented");
  });
});