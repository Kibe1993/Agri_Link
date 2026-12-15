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

  describe("organisation table", () => {
    it("public can read active organisations", async () => {
      expect.fail("Not implemented");
    });

    it("organisation member can read own organisation", async () => {
      expect.fail("Not implemented");
    });

    it("non-member cannot read suspended organisation", async () => {
      expect.fail("Not implemented");
    });

    it("only owner/admin role can update organisation details", async () => {
      expect.fail("Not implemented");
    });

    it("staff_member cannot update organisation details", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("organisation_member table", () => {
    it("organisation member can read members of own organisation", async () => {
      expect.fail("Not implemented");
    });

    it("non-member cannot read members of another organisation", async () => {
      expect.fail("Not implemented");
    });

    it("owner can insert new members", async () => {
      expect.fail("Not implemented");
    });

    it("owner can update member roles", async () => {
      expect.fail("Not implemented");
    });

    it("owner can remove members", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("organisation_invitation table", () => {
    it("organisation member can read invitations for own organisation", async () => {
      expect.fail("Not implemented");
    });

    it("non-member cannot read invitations", async () => {
      expect.fail("Not implemented");
    });

    it("owner/admin can create invitations", async () => {
      expect.fail("Not implemented");
    });

    it("invitee can accept invitation via token", async () => {
      expect.fail("Not implemented");
    });

    it("expired invitations cannot be accepted", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("service_offering table", () => {
    it("public can read active + approved service offerings", async () => {
      expect.fail("Not implemented");
    });

    it("provider can read own offerings (any status)", async () => {
      expect.fail("Not implemented");
    });

    it("provider can insert own offerings", async () => {
      expect.fail("Not implemented");
    });

    it("provider can update own offerings (non-status fields)", async () => {
      expect.fail("Not implemented");
    });

    it("provider cannot change status via authenticated client", async () => {
      expect.fail("Not implemented");
    });

    it("organisation member can manage offerings for own organisation", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("institutional_offering table", () => {
    it("public can read active + approved institutional offerings", async () => {
      expect.fail("Not implemented");
    });

    it("organisation member can read own offerings (any status)", async () => {
      expect.fail("Not implemented");
    });

    it("organisation member can insert offerings for own organisation", async () => {
      expect.fail("Not implemented");
    });

    it("non-member cannot insert offerings for organisation", async () => {
      expect.fail("Not implemented");
    });

    it("member cannot change status via authenticated client", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("subscription table", () => {
    it("owner profile can read own subscriptions", async () => {
      expect.fail("Not implemented");
    });

    it("organisation member can read own organisation subscriptions", async () => {
      expect.fail("Not implemented");
    });

    it("non-owner cannot read another profile's subscriptions", async () => {
      expect.fail("Not implemented");
    });

    it("authenticated client cannot insert subscriptions (service-role only)", async () => {
      expect.fail("Not implemented");
    });

    it("authenticated client cannot update subscriptions (service-role only)", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("verification_submission table", () => {
    it("submitter can read own submissions", async () => {
      expect.fail("Not implemented");
    });

    it("submitter can create submissions", async () => {
      expect.fail("Not implemented");
    });

    it("submitter can update own submissions (for corrections)", async () => {
      expect.fail("Not implemented");
    });

    it("non-submitter cannot read another user's submissions", async () => {
      expect.fail("Not implemented");
    });

    it("admin can read all submissions via service role", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("verification_review table", () => {
    it("submitter can read reviews for own submissions", async () => {
      expect.fail("Not implemented");
    });

    it("non-submitter cannot read reviews", async () => {
      expect.fail("Not implemented");
    });

    it("authenticated client cannot insert reviews (service-role only)", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("service_enquiry table", () => {
    it("enquirer can read own enquiries", async () => {
      expect.fail("Not implemented");
    });

    it("provider can read enquiries for own offerings", async () => {
      expect.fail("Not implemented");
    });

    it("enquirer can create enquiries", async () => {
      expect.fail("Not implemented");
    });

    it("provider can respond to enquiries for own offerings", async () => {
      expect.fail("Not implemented");
    });

    it("non-related user cannot read enquiries", async () => {
      expect.fail("Not implemented");
    });
  });

  describe("institutional_enquiry table", () => {
    it("enquirer can read own enquiries", async () => {
      expect.fail("Not implemented");
    });

    it("organisation member can read enquiries for own offerings", async () => {
      expect.fail("Not implemented");
    });

    it("enquirer can create enquiries", async () => {
      expect.fail("Not implemented");
    });

    it("organisation member can respond to enquiries", async () => {
      expect.fail("Not implemented");
    });

    it("non-related user cannot read enquiries", async () => {
      expect.fail("Not implemented");
    });
  });
});