import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "E2E Scenario B — reaction + filter",
  () => {
    it("like → counters update → dislike switch → counters swap → circumvention rejected → legitimate allowed", async () => {
      expect.fail("Requires local Supabase + dev server + authenticated user");
    });
  },
);