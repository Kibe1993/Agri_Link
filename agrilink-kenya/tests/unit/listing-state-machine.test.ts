import { describe, it, expect } from "vitest";
import {
  canTransition,
  getValidTransitions,
  InvalidTransitionError,
} from "@/lib/listing-state-machine";
import type { ListingStatus } from "@/types/listing.types";

const ALL_STATUSES: ListingStatus[] = [
  "draft",
  "awaiting_payment",
  "payment_processing",
  "pending_review",
  "corrections_requested",
  "active",
  "rejected",
  "sold",
  "expired",
  "paused",
  "suspended",
];

describe("listing state machine — canTransition", () => {
  describe("valid transitions", () => {
    const validCases: Array<[ListingStatus, ListingStatus]> = [
      ["draft", "awaiting_payment"],
      ["draft", "suspended"],
      ["awaiting_payment", "payment_processing"],
      ["awaiting_payment", "pending_review"],
      ["awaiting_payment", "draft"],
      ["awaiting_payment", "suspended"],
      ["payment_processing", "pending_review"],
      ["payment_processing", "active"],
      ["payment_processing", "awaiting_payment"],
      ["payment_processing", "suspended"],
      ["pending_review", "active"],
      ["pending_review", "rejected"],
      ["pending_review", "corrections_requested"],
      ["pending_review", "suspended"],
      ["corrections_requested", "draft"],
      ["corrections_requested", "suspended"],
      ["active", "sold"],
      ["active", "expired"],
      ["active", "suspended"],
      ["active", "paused"],
      ["rejected", "draft"],
      ["rejected", "suspended"],
      ["expired", "awaiting_payment"],
      ["expired", "suspended"],
      ["paused", "active"],
      ["paused", "suspended"],
      ["suspended", "active"],
      ["suspended", "draft"],
      ["suspended", "paused"],
    ];

    it.each(validCases)("allows %s → %s", (from, to) => {
      expect(canTransition(from, to)).toBe(true);
    });
  });

  describe("invalid transitions", () => {
    const invalidCases: Array<[ListingStatus, ListingStatus]> = [
      ["draft", "active"],
      ["draft", "sold"],
      ["draft", "pending_review"],
      ["awaiting_payment", "active"],
      ["awaiting_payment", "sold"],
      ["payment_processing", "draft"],
      ["payment_processing", "sold"],
      ["pending_review", "draft"],
      ["pending_review", "payment_processing"],
      ["corrections_requested", "active"],
      ["corrections_requested", "pending_review"],
      ["active", "draft"],
      ["active", "pending_review"],
      ["active", "awaiting_payment"],
      ["rejected", "active"],
      ["rejected", "pending_review"],
      ["expired", "active"],
      ["expired", "draft"],
      ["paused", "draft"],
      ["paused", "sold"],
      ["suspended", "sold"],
      ["suspended", "expired"],
      ["suspended", "rejected"],
    ];

    it.each(invalidCases)("rejects %s → %s", (from, to) => {
      expect(canTransition(from, to)).toBe(false);
    });
  });

  describe("terminal state — sold", () => {
    it("sold has no valid transitions", () => {
      expect(getValidTransitions("sold")).toEqual([]);
    });

    it("rejects all transitions from sold", () => {
      for (const to of ALL_STATUSES) {
        if (to === "sold") continue;
        expect(canTransition("sold", to)).toBe(false);
      }
    });
  });

  describe("self-transitions", () => {
    it.each(ALL_STATUSES)("rejects %s → %s (self-transition)", (status) => {
      expect(canTransition(status, status)).toBe(false);
    });
  });
});

describe("listing state machine — getValidTransitions", () => {
  it("returns correct transitions for draft", () => {
    expect(getValidTransitions("draft")).toEqual(["awaiting_payment", "suspended"]);
  });

  it("returns correct transitions for active", () => {
    expect(getValidTransitions("active")).toEqual(["sold", "expired", "suspended", "paused"]);
  });

  it("returns empty array for sold (terminal)", () => {
    expect(getValidTransitions("sold")).toEqual([]);
  });

  it("returns correct transitions for suspended", () => {
    expect(getValidTransitions("suspended")).toEqual(["active", "draft", "paused"]);
  });
});

describe("listing state machine — InvalidTransitionError", () => {
  it("creates error with correct message", () => {
    const error = new InvalidTransitionError("draft", "active");
    expect(error.message).toBe('Cannot transition from "draft" to "active"');
  });

  it("sets name to InvalidTransitionError", () => {
    const error = new InvalidTransitionError("active", "draft");
    expect(error.name).toBe("InvalidTransitionError");
  });

  it("sets statusCode to 422", () => {
    const error = new InvalidTransitionError("sold", "active");
    expect(error.statusCode).toBe(422);
  });

  it("extends Error", () => {
    const error = new InvalidTransitionError("draft", "sold");
    expect(error).toBeInstanceOf(Error);
  });
});