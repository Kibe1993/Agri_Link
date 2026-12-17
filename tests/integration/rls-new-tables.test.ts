import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "RLS — new tables from unified profile workstream",
  () => {
    describe("profile_activity", () => {
      it("owner can read own profile_activity rows", async () => {
        expect.fail("Not implemented — requires local Supabase with RLS + seeded profile_activity");
      });

      it("owner can insert own profile_activity row", async () => {
        expect.fail("Not implemented — requires local Supabase");
      });

      it("owner can delete own profile_activity row", async () => {
        expect.fail("Not implemented — requires local Supabase");
      });

      it("different user cannot read another's profile_activity", async () => {
        expect.fail("Not implemented — requires local Supabase");
      });

      it("anon cannot read profile_activity", async () => {
        expect.fail("Not implemented — requires local Supabase");
      });
    });

    describe("commercial_pricing_bracket", () => {
      it("anon can read active brackets (public read)", async () => {
        expect.fail("Not implemented — requires local Supabase");
      });

      it("authenticated user can read active brackets", async () => {
        expect.fail("Not implemented — requires local Supabase");
      });

      it("non-admin cannot insert bracket", async () => {
        expect.fail("Not implemented — requires local Supabase");
      });

      it("non-admin cannot update bracket", async () => {
        expect.fail("Not implemented — requires local Supabase");
      });

      it("admin can insert/update brackets", async () => {
        expect.fail("Not implemented — requires local Supabase");
      });
    });

    describe("bracket_token_rate", () => {
      it("anon can read active token rates (public read)", async () => {
        expect.fail("Not implemented — requires local Supabase");
      });

      it("non-admin cannot insert/update token rate", async () => {
        expect.fail("Not implemented — requires local Supabase");
      });

      it("admin can insert/update token rates", async () => {
        expect.fail("Not implemented — requires local Supabase");
      });
    });

    describe("category_bracket_mapping", () => {
      it("anon can read active mappings (public read)", async () => {
        expect.fail("Not implemented — requires local Supabase");
      });

      it("non-admin cannot insert/update mapping", async () => {
        expect.fail("Not implemented — requires local Supabase");
      });

      it("admin can insert/update mappings", async () => {
        expect.fail("Not implemented — requires local Supabase");
      });
    });

    describe("saved_seller", () => {
      it("owner can read own saved_seller rows", async () => {
        expect.fail("Not implemented — requires local Supabase");
      });

      it("owner can insert own saved_seller row", async () => {
        expect.fail("Not implemented — requires local Supabase");
      });

      it("owner can delete own saved_seller row", async () => {
        expect.fail("Not implemented — requires local Supabase");
      });

      it("different user cannot read another's saved_seller", async () => {
        expect.fail("Not implemented — requires local Supabase");
      });

      it("anon cannot read saved_seller (private)", async () => {
        expect.fail("Not implemented — requires local Supabase");
      });
    });

    describe("listing new columns (state/classification/bracket)", () => {
      it("owner cannot set payment_state directly via authenticated client", async () => {
        expect.fail("Not implemented — requires local Supabase with column-level RLS trigger");
      });

      it("owner cannot set publication_state directly via authenticated client", async () => {
        expect.fail("Not implemented — requires local Supabase");
      });

      it("owner cannot set commercial_bracket_id directly via authenticated client", async () => {
        expect.fail("Not implemented — requires local Supabase");
      });

      it("service role can set state columns (bypasses RLS)", async () => {
        expect.fail("Not implemented — requires local Supabase");
      });
    });
  },
);