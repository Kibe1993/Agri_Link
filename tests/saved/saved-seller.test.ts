import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Saved sellers — toggle + constraints",
  () => {
    it("toggle adds saved seller relationship", async () => {
      expect.fail("Not implemented — requires local Supabase with two seeded profiles");
    });

    it("toggle removes existing saved seller (idempotent toggle)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("duplicate prevented by unique constraint (profile_id, seller_profile_id)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("cannot save self (check constraint or service-level guard)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("cascade on delete when seller profile removed", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("visitor access denied (RLS — anon cannot read saved_seller)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("different authenticated user cannot read another's saved sellers", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);