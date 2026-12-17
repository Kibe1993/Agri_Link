import { describe, it, expect } from "vitest";
import { validateStateCombination } from "@/services/listing-state.service";
import { AuthorizationError } from "@/types/auth.types";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe("validateStateCombination — 5-dimensional state rules", () => {
  it("allows published commercial listing with paid payment", () => {
    const result = validateStateCombination("paid", "consumed", "verified", "approved", "published", true);
    expect(result.valid).toBe(true);
  });

  it("rejects published commercial listing without payment", () => {
    const result = validateStateCombination("unpaid", "eligible", "verified", "approved", "published", true);
    expect(result.valid).toBe(false);
    expect(result.reason).toContain("Cannot publish commercial listing without paid payment");
  });

  it("rejects published listing with rejected moderation", () => {
    const result = validateStateCombination("paid", "consumed", "verified", "rejected", "published", true);
    expect(result.valid).toBe(false);
    expect(result.reason).toContain("Cannot publish rejected listing");
  });

  it("rejects published listing with suspended moderation", () => {
    const result = validateStateCombination("paid", "consumed", "verified", "suspended", "published", true);
    expect(result.valid).toBe(false);
    expect(result.reason).toContain("Cannot publish suspended listing");
  });

  it("rejects published commercial listing with pending verification", () => {
    const result = validateStateCombination("paid", "consumed", "pending", "approved", "published", true);
    expect(result.valid).toBe(false);
    expect(result.reason).toContain("pending verification");
  });

  it("rejects published commercial listing with failed payment", () => {
    const result = validateStateCombination("failed", "eligible", "verified", "approved", "published", true);
    expect(result.valid).toBe(false);
    expect(result.reason).toContain("Cannot publish commercial listing without paid payment");
  });

  it("rejects published commercial listing with refunded payment", () => {
    const result = validateStateCombination("refunded", "eligible", "verified", "approved", "published", true);
    expect(result.valid).toBe(false);
    expect(result.reason).toContain("Cannot publish commercial listing without paid payment");
  });

  it("rejects published community listing with failed payment (rule 5)", () => {
    const result = validateStateCombination("failed", "eligible", "verified", "approved", "published", false);
    expect(result.valid).toBe(false);
    expect(result.reason).toContain("failed payment");
  });

  it("rejects published community listing with refunded payment (rule 6)", () => {
    const result = validateStateCombination("refunded", "eligible", "verified", "approved", "published", false);
    expect(result.valid).toBe(false);
    expect(result.reason).toContain("refunded payment");
  });

  it("allows published community listing without payment", () => {
    const result = validateStateCombination(null, "not_applicable", "unverified", "approved", "published", false);
    expect(result.valid).toBe(true);
  });

  it("allows draft commercial listing without payment", () => {
    const result = validateStateCombination("unpaid", "eligible", "unverified", null, "draft", true);
    expect(result.valid).toBe(true);
  });

  it("rejects consumed entitlement with invalid payment state", () => {
    const result = validateStateCombination("failed", "consumed", "verified", "approved", "draft", true);
    expect(result.valid).toBe(false);
    expect(result.reason).toContain("Consumed entitlement with invalid payment state");
  });

  it("allows consumed entitlement with paid payment", () => {
    const result = validateStateCombination("paid", "consumed", "verified", "approved", "draft", true);
    expect(result.valid).toBe(true);
  });

  it("allows consumed entitlement with null payment (community)", () => {
    const result = validateStateCombination(null, "consumed", "unverified", "approved", "published", false);
    expect(result.valid).toBe(true);
  });

  it("allows unpublished commercial listing with unpaid payment", () => {
    const result = validateStateCombination("unpaid", "eligible", "unverified", null, "unpublished", true);
    expect(result.valid).toBe(true);
  });

  it("allows paused commercial listing", () => {
    const result = validateStateCombination("paid", "consumed", "verified", "approved", "paused", true);
    expect(result.valid).toBe(true);
  });

  it("allows expired commercial listing", () => {
    const result = validateStateCombination("paid", "exhausted", "verified", "approved", "expired", true);
    expect(result.valid).toBe(true);
  });

  it("returns only { valid: true } without reason for valid combinations", () => {
    const result = validateStateCombination("paid", "consumed", "verified", "approved", "published", true);
    expect(result.valid).toBe(true);
    expect(result.reason).toBeUndefined();
  });
});

describe.skipIf(!SUPABASE_AVAILABLE)(
  "transitionListingState — DB-backed 5d transition RPC",
  () => {
    it("calls transition_listing_state_5d RPC and returns result", async () => {
      expect.fail("Not implemented — requires local Supabase with transition_listing_state_5d RPC");
    });

    it("throws AuthorizationError when session has no profile", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("throws AuthorizationError when non-owner non-admin attempts transition", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("allows admin to transition any listing state", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("throws when listing does not exist", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);

describe("AuthorizationError — shape", () => {
  it("is constructable with message and status", () => {
    const err = new AuthorizationError("test", 403);
    expect(err.message).toBe("test");
    expect(err.statusCode).toBe(403);
  });
});