import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Onboarding Flow — integration (P4-R1 through P4-R6)",
  () => {
    it("buyer-only user redirected to /dashboard/buyer (not seller)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("seller redirected to /dashboard/seller", async () => {
      expect.fail("Not implemented");
    });

    it("supplier sees business info form", async () => {
      expect.fail("Not implemented");
    });

    it("service_provider sees professional info form", async () => {
      expect.fail("Not implemented");
    });

    it("institution_representative sees organisation selection form", async () => {
      expect.fail("Not implemented");
    });

    it("adding capability later only shows new steps (progressive P4-R3)", async () => {
      expect.fail("Not implemented");
    });

    it("existing capabilities preserved when adding new one (P2-T13 fix)", async () => {
      expect.fail("Not implemented");
    });

    it("verification is separate from registration (P4-R6)", async () => {
      expect.fail("Not implemented");
    });

    it("existing farmer/buyer onboarding still works (P4-R5 regression)", async () => {
      expect.fail("Not implemented");
    });
  },
);