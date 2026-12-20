import { describe, it, expect } from "vitest";
import { OWNER_ACTION_MATRIX } from "@/components/listing-owner-actions";

const EXPECTED: Record<string, { publish: boolean; edit: boolean; delete: boolean }> = {
  draft: { publish: true, edit: true, delete: true },
  awaiting_payment: { publish: true, edit: true, delete: true },
  payment_processing: { publish: false, edit: true, delete: true },
  pending_review: { publish: false, edit: true, delete: true },
  active: { publish: false, edit: true, delete: true },
  sold: { publish: false, edit: false, delete: true },
  expired: { publish: false, edit: false, delete: true },
  suspended: { publish: false, edit: false, delete: false },
  rejected: { publish: false, edit: true, delete: true },
  corrections_requested: { publish: true, edit: true, delete: true },
};

function gate(status: string) {
  const entry = OWNER_ACTION_MATRIX[status];
  if (!entry) throw new Error(`No gate for status ${status}`);
  return entry;
}

describe("OWNER_ACTION_MATRIX", () => {
  for (const [status, expected] of Object.entries(EXPECTED)) {
    it(`gates ${status} → publish=${expected.publish} edit=${expected.edit} delete=${expected.delete}`, () => {
      expect(gate(status)).toEqual(expected);
    });
  }

  it("does not allow publish from active state", () => {
    expect(gate("active").publish).toBe(false);
  });

  it("disables all actions for suspended state", () => {
    expect(gate("suspended")).toEqual({
      publish: false,
      edit: false,
      delete: false,
    });
  });
});