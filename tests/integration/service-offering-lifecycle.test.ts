import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Service Offering Lifecycle — integration (Corrections 3, 10)",
  () => {
    it("full lifecycle: draft → publish → moderate → active → archive", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("creator departs → org-owned offering survives (Correction 3)", async () => {
      expect.fail("Not implemented");
    });

    it("price NOT NULL enforced for non-quote_required pricing (Correction 10)", async () => {
      expect.fail("Not implemented");
    });

    it("price >= 0 enforced (Correction 10)", async () => {
      expect.fail("Not implemented");
    });

    it("status history recorded on each transition", async () => {
      expect.fail("Not implemented");
    });

    it("invalid status transition rejected (P0003)", async () => {
      expect.fail("Not implemented");
    });
  },
);