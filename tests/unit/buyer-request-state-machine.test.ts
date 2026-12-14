import { describe, it, expect } from "vitest";
import {
  canTransition,
  getValidTransitions,
} from "@/lib/buyer-request-state-machine";
import type { BuyerRequestStatus } from "@/types/buyer-request.types";

const ALL_STATUSES: BuyerRequestStatus[] = [
  "active",
  "paused",
  "fulfilled",
  "expired",
  "deleted",
];

describe("buyer request state machine — canTransition", () => {
  describe("valid transitions", () => {
    const validCases: Array<[BuyerRequestStatus, BuyerRequestStatus]> = [
      ["active", "paused"],
      ["active", "fulfilled"],
      ["active", "expired"],
      ["active", "deleted"],
      ["paused", "active"],
      ["paused", "deleted"],
      ["fulfilled", "deleted"],
      ["expired", "active"],
      ["expired", "deleted"],
    ];

    it.each(validCases)("allows %s → %s", (from, to) => {
      expect(canTransition(from, to)).toBe(true);
    });
  });

  describe("invalid transitions", () => {
    const invalidCases: Array<[BuyerRequestStatus, BuyerRequestStatus]> = [
      ["active", "active"],
      ["paused", "paused"],
      ["paused", "fulfilled"],
      ["paused", "expired"],
      ["fulfilled", "active"],
      ["fulfilled", "paused"],
      ["fulfilled", "expired"],
      ["fulfilled", "fulfilled"],
      ["expired", "paused"],
      ["expired", "fulfilled"],
      ["expired", "expired"],
    ];

    it.each(invalidCases)("rejects %s → %s", (from, to) => {
      expect(canTransition(from, to)).toBe(false);
    });
  });

  describe("terminal state — deleted", () => {
    it("deleted has no valid transitions", () => {
      expect(getValidTransitions("deleted")).toEqual([]);
    });

    it("rejects all transitions from deleted", () => {
      for (const to of ALL_STATUSES) {
        if (to === "deleted") continue;
        expect(canTransition("deleted", to)).toBe(false);
      }
    });
  });
});

describe("buyer request state machine — getValidTransitions", () => {
  it("returns correct transitions for active", () => {
    expect(getValidTransitions("active")).toEqual([
      "paused",
      "fulfilled",
      "expired",
      "deleted",
    ]);
  });

  it("returns correct transitions for paused", () => {
    expect(getValidTransitions("paused")).toEqual(["active", "deleted"]);
  });

  it("returns correct transitions for fulfilled", () => {
    expect(getValidTransitions("fulfilled")).toEqual(["deleted"]);
  });

  it("returns correct transitions for expired", () => {
    expect(getValidTransitions("expired")).toEqual(["active", "deleted"]);
  });

  it("returns empty array for deleted (terminal)", () => {
    expect(getValidTransitions("deleted")).toEqual([]);
  });
});