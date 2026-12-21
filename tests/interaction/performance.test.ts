import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "performance — spec §4.1 targets",
  () => {
    it("reaction toggle p95 < 200ms", async () => {
      expect.fail("Requires local Supabase + dev server + load testing tool");
    });

    it("comment submit (incl. filter) p95 < 500ms", async () => {
      expect.fail("Requires local Supabase + dev server");
    });

    it("comment page fetch p95 < 600ms", async () => {
      expect.fail("Requires local Supabase + dev server");
    });

    it("filter evaluation < 50ms", async () => {
      expect.fail("Requires local Supabase + dev server");
    });

    it("moderation decision p95 < 300ms", async () => {
      expect.fail("Requires local Supabase + dev server + admin auth");
    });
  },
);