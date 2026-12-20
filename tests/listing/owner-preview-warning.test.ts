import { describe, it, expect } from "vitest";
import { resolveOwnerPreviewWarning } from "@/components/owner-preview-warning";

describe("resolveOwnerPreviewWarning", () => {
  it("returns null for active state", () => {
    expect(resolveOwnerPreviewWarning("active", false)).toBeNull();
    expect(resolveOwnerPreviewWarning("active", true)).toBeNull();
  });

  it("returns null for sold/expired/suspended", () => {
    expect(resolveOwnerPreviewWarning("sold", false)).toBeNull();
    expect(resolveOwnerPreviewWarning("expired", true)).toBeNull();
    expect(resolveOwnerPreviewWarning("suspended", false)).toBeNull();
  });

  it("draft + community mentions making visible", () => {
    const copy = resolveOwnerPreviewWarning("draft", false);
    expect(copy).not.toBeNull();
    expect(copy!.body).toMatch(/visible to buyers/);
  });

  it("draft + commercial does NOT promise visibility without payment", () => {
    const copy = resolveOwnerPreviewWarning("draft", true);
    expect(copy).not.toBeNull();
    expect(copy!.body).toMatch(/paid|credit/i);
    expect(copy!.body).toMatch(/not be visible to buyers until/i);
  });

  it("awaiting_payment + commercial requires payment/credit", () => {
    const copy = resolveOwnerPreviewWarning("awaiting_payment", true);
    expect(copy).not.toBeNull();
    expect(copy!.body).toMatch(/pay.*listing fee.*credit/i);
    expect(copy!.body).toMatch(/not be visible to buyers until/i);
  });

  it("payment_processing states listing not yet visible", () => {
    const copy = resolveOwnerPreviewWarning("payment_processing", true);
    expect(copy).not.toBeNull();
    expect(copy!.body).toMatch(/not yet visible to buyers/i);
  });

  it("pending_review states not yet visible to buyers", () => {
    const copy = resolveOwnerPreviewWarning("pending_review", false);
    expect(copy).not.toBeNull();
    expect(copy!.body).toMatch(/not yet visible to buyers/i);
  });

  it("rejected offers edit/republish or delete", () => {
    const copy = resolveOwnerPreviewWarning("rejected", false);
    expect(copy).not.toBeNull();
    expect(copy!.body).toMatch(/republish.*delete|delete.*republish/i);
  });

  it("every commercial payment-state copy contains a payment/credit qualifier", () => {
    const paymentStates = ["draft", "awaiting_payment", "payment_processing"];
    for (const status of paymentStates) {
      const copy = resolveOwnerPreviewWarning(status, true);
      expect(copy).not.toBeNull();
      expect(copy!.body).toMatch(/paid|credit|payment|not.*visible/i);
    }
  });

  it("no commercial draft/awaiting_payment copy promises visibility without payment", () => {
    for (const status of ["draft", "awaiting_payment"] as const) {
      const copy = resolveOwnerPreviewWarning(status, true);
      expect(copy).not.toBeNull();
      expect(copy!.body).toMatch(/not be visible to buyers until/i);
    }
  });
});