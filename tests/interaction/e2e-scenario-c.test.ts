import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "E2E Scenario C — four-category + moderation",
  () => {
    it("service comment + institutional comment → report → moderator removes → audit + notification", async () => {
      expect.fail("Requires local Supabase + dev server + admin auth");
    });
  },
);