import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)("RLS — Row Level Security policies", () => {
  describe("profile table", () => {
    it("authenticated user can read own profile via auth.jwt() ->> 'sub'", async () => {
      expect.fail("Not implemented — requires local Supabase + Clerk JWT template");
    });

    it("authenticated user can update own profile", async () => {
      expect.fail("Not implemented");
    });

    it("anon can read active profiles (public read policy)", async () => {
      expect.fail("Not implemented");
    });

    it("authenticated user cannot read another user's non-active profile", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("listing table", () => {
    it("anon can read active + approved + non-expired listings", async () => {
      expect.fail("Not implemented");
    });

    it("seller can read own listings (any status)", async () => {
      expect.fail("Not implemented");
    });

    it("seller can insert own listings", async () => {
      expect.fail("Not implemented");
    });

    it("seller can update own listings (non-status fields only)", async () => {
      expect.fail("Not implemented");
    });

    it("seller cannot change status via authenticated client (trigger blocks)", async () => {
      expect.fail("Not implemented");
    });

    it("seller cannot change moderation_status via authenticated client", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("listing_image table", () => {
    it("public can read listing images", async () => {
      expect.fail("Not implemented");
    });

    it("owner can insert/update/delete images for own listings", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("listing_status_history table", () => {
    it("owner can read status history for own listings", async () => {
      expect.fail("Not implemented");
    });

    it("authenticated client cannot insert (service-role only)", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("payment table", () => {
    it("owner can read own payments", async () => {
      expect.fail("Not implemented");
    });

    it("owner can insert own payments", async () => {
      expect.fail("Not implemented");
    });

    it("owner can update own payments", async () => {
      expect.fail("Not implemented");
    });

    it("authenticated user cannot read another user's payments", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("listing_credit table", () => {
    it("owner can read own credits", async () => {
      expect.fail("Not implemented");
    });

    it("owner can update own credits (decrement)", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("credit_transaction table", () => {
    it("owner can read own credit transactions", async () => {
      expect.fail("Not implemented");
    });

    it("owner can insert transactions for own credits", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("buyer_request table", () => {
    it("owner can manage own buyer requests", async () => {
      expect.fail("Not implemented");
    });

    it("public can read active + non-expired buyer requests", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("favorite table", () => {
    it("owner can manage own favorites", async () => {
      expect.fail("Not implemented");
    });

    it("authenticated user cannot read another user's favorites", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("contact_event table", () => {
    it("listing owner can read contact events for own listings", async () => {
      expect.fail("Not implemented");
    });

    it("buyer can read own contact events", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("listing_view table", () => {
    it("listing owner can read listing views for own listings", async () => {
      expect.fail("Not implemented");
    });

    it("buyer can read own listing views", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("notification table", () => {
    it("owner can read own notifications via auth.jwt() ->> 'sub'", async () => {
      expect.fail("Not implemented");
    });

    it("owner can update own notifications", async () => {
      expect.fail("Not implemented");
    });

    it("owner can delete own notifications", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("audit_log table", () => {
    it("authenticated client cannot read audit log (using(false))", async () => {
      expect.fail("Not implemented");
    });

    it("service-role client can read audit log", async () => {
      expect.fail("Not implemented");
    });
  });
});