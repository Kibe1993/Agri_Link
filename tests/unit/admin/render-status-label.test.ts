import { describe, it, expect } from "vitest";
import { renderStatusLabel } from "@/lib/admin/render-status-label";

describe("renderStatusLabel", () => {
  it("returns '—' for null", () => {
    expect(renderStatusLabel(null)).toBe("—");
  });

  it("returns '—' for undefined", () => {
    expect(renderStatusLabel(undefined)).toBe("—");
  });

  it("replaces underscores with spaces by default", () => {
    expect(renderStatusLabel("pending_review")).toBe("pending review");
    expect(renderStatusLabel("corrections_requested")).toBe("corrections requested");
  });

  it("passes through values with no underscores unchanged", () => {
    expect(renderStatusLabel("active")).toBe("active");
  });

  it("applies a custom transform when provided", () => {
    expect(renderStatusLabel("pending_review", (s) => s.toUpperCase())).toBe("PENDING_REVIEW");
  });

  it("returns '—' for null even with a custom transform", () => {
    expect(renderStatusLabel(null, (s) => s.toUpperCase())).toBe("—");
  });
});