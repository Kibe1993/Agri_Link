import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "E2E Scenario A — full comment lifecycle",
  () => {
    it("comment created → edited → reply posted → original soft-deleted → moderator hides reply → author notified", async () => {
      expect.fail("Requires local Supabase + dev server + two authenticated users + admin");
    });
  },
);