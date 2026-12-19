import { describe, it, expect } from "vitest";
import { renderStatusLabel } from "@/lib/admin/render-status-label";

// Spec §9 test 22: admin null-safe rendering.
describe("admin null-safe render", () => {
  it("renderStatusLabel(null) returns '—'", () => {
    expect(renderStatusLabel(null)).toBe("—");
  });

  it("renderStatusLabel('pending_review') returns 'pending review'", () => {
    expect(renderStatusLabel("pending_review")).toBe("pending review");
  });

  it("renderStatusLabel(undefined) returns '—'", () => {
    expect(renderStatusLabel(undefined)).toBe("—");
  });
});