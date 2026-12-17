import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "saved-seller.service — toggleSavedSeller",
  () => {
    it("saves a seller when not already saved", async () => {
      expect.fail("Not implemented — requires local Supabase with seeded profiles");
    });

    it("unsaves a seller when already saved (returns saved=false)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("throws AuthorizationError when session has no profile", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("throws AuthorizationError when saving self", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "saved-seller.service — getSavedSellers",
  () => {
    it("returns saved sellers ordered by created_at desc", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("returns empty array when session has no profile", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("returns only sellers saved by the requesting profile", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);