import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Verification Corrections Lifecycle — Correction 6",
  () => {
    it("full corrections flow: submit → corrections_requested → resubmitted → approved", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("corrections_note is preserved after resubmission", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("submitter cannot change verification_type during correction", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("submitter cannot change organisation_id during correction", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("submitter cannot change category_id during correction", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("entity verification_status remains pending_verification during corrections", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("reviewer can see corrections_note in review history", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);