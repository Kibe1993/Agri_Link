import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Integration — POST /api/commercial-classification/preview",
  () => {
    it("returns classification result without persisting (side-effect-free)", async () => {
      expect.fail("Not implemented — requires local Supabase + dev server + auth");
    });

    it("returns isCommercial=false for start_discussion activity", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("returns bracket from category mapping for mapped category", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("returns source=unmapped for category with no mapping", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("no listing row created after preview call", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("no audit log written after preview call", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("rejects invalid input with 400", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);