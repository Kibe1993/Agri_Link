import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Verification Workflow Integration — submit → review → approve/reject (P6-R4, P6-R5)",
  () => {
    it("complete approve flow: create → submit → review(approve) → entity verified", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("complete reject flow: create → submit → review(reject) → entity rejected", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("RLS blocks non-owner from viewing others' submissions", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("RLS allows admin to view all submissions", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("verification_review is append-only (RESTRICT on delete)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);