import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Admin audit trail — all config changes audited",
  () => {
    it("bracket create writes audit log with actor, action, target, after", async () => {
      expect.fail("Not implemented — requires local Supabase + admin session");
    });

    it("bracket update writes audit log with before/after", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("token rate set writes audit log", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("category mapping create writes audit log", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("category mapping update writes audit log", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("ordinary user config change rejected (403) — no audit log written", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("audit log entries are immutable (append-only, no update/delete)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("audit log entry includes timestamp and actor clerk_user_id", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);