import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Institutional Offering Lifecycle — integration (Corrections 2, 9, 10)",
  () => {
    it("full lifecycle: draft → submit → verify institution → moderate → active", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("no in-app application fields (Correction 9)", async () => {
      expect.fail("Not implemented");
    });

    it("invalid loan_amount range rejected (Correction 10)", async () => {
      expect.fail("Not implemented");
    });

    it("invalid interest_rate range rejected (Correction 10)", async () => {
      expect.fail("Not implemented");
    });

    it("invalid repayment_term range rejected (Correction 10)", async () => {
      expect.fail("Not implemented");
    });

    it("created_by ON DELETE SET NULL (Correction 2)", async () => {
      expect.fail("Not implemented");
    });

    it("organisation_id NOT NULL enforced", async () => {
      expect.fail("Not implemented");
    });
  },
);