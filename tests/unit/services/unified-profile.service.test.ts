import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "unified-profile.service — getProfileOverview",
  () => {
    it("returns overview with listing counts for owner", async () => {
      expect.fail("Not implemented — requires local Supabase with seeded profile + listings");
    });

    it("includes credit balance, subscription status, payment stats for owner", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("omits credit/subscription/payment stats for visitor", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("throws AuthorizationError when session has no profile", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("throws NotFoundError when profile does not exist", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("computes listing counts correctly (total, published, draft, expired, rejected)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "unified-profile.service — getPublicProfile",
  () => {
    it("returns public profile with activities and public listing count", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("throws NotFoundError for inactive profile", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("throws NotFoundError for non-existent username", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("does not expose private fields (credit, payment, settings)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);