import { describe, it, expect } from "vitest";
import { STATUS_BADGE_MAP } from "@/components/profile/listing-status-badge";

const ALLOWED_LABELS = new Set([
  "Unpublished",
  "Published",
  "Pending review",
  "Rejected",
  "Expired",
  "Paused",
  "Sold",
]);

function badge(status: string) {
  const entry = STATUS_BADGE_MAP[status];
  if (!entry) throw new Error(`No mapping for status ${status}`);
  return entry;
}

describe("STATUS_BADGE_MAP vocabulary", () => {
  it("maps draft to Unpublished", () => {
    expect(badge("draft").label).toBe("Unpublished");
    expect(badge("draft").variant).toBe("unpublished");
  });

  it("maps awaiting_payment to Unpublished", () => {
    expect(badge("awaiting_payment").label).toBe("Unpublished");
  });

  it("maps active to Published", () => {
    expect(badge("active").label).toBe("Published");
    expect(badge("active").variant).toBe("published");
  });

  it("maps pending_review to Pending review", () => {
    expect(badge("pending_review").label).toBe("Pending review");
  });

  it("maps corrections_requested to Pending review", () => {
    expect(badge("corrections_requested").label).toBe("Pending review");
  });

  it("maps rejected/expired/suspended/sold to terminal vocabulary", () => {
    expect(badge("rejected").label).toBe("Rejected");
    expect(badge("expired").label).toBe("Expired");
    expect(badge("suspended").label).toBe("Paused");
    expect(badge("sold").label).toBe("Sold");
  });

  it("never produces Unverified for any listing status", () => {
    for (const mapping of Object.values(STATUS_BADGE_MAP)) {
      expect(mapping.label).not.toBe("Unverified");
      expect(mapping.label).not.toBe("Not verified");
      expect(ALLOWED_LABELS.has(mapping.label)).toBe(true);
    }
  });
});