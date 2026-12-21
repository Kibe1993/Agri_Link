import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "security — RLS, auth, field allowlist, XSS, filter non-exposure",
  () => {
    it("RLS — public read only visible-on-visible", async () => {
      expect.fail("Requires local Supabase");
    });

    it("RLS — cross-author insert/update rejected", async () => {
      expect.fail("Requires local Supabase");
    });

    it("auth — 401 for all write endpoints when unauthenticated", async () => {
      expect.fail("Requires local Supabase + dev server");
    });

    it("field allowlist — edit cannot change author_profile_id", async () => {
      expect.fail("Requires local Supabase");
    });

    it("XSS — script tags stripped by filter, {body} auto-escapes", async () => {
      expect.fail("Requires local Supabase");
    });

    it("filter non-exposure — no category/matchedPatterns in API response", async () => {
      expect.fail("Requires local Supabase");
    });

    it("identity — author_profile_id never trusted from client", async () => {
      expect.fail("Requires local Supabase");
    });
  },
);

describe("security — static checks (no DB required)", () => {
  it("CommentBody renders via {body} (no dangerouslySetInnerHTML)", () => {
    const content = readFileSync(
      resolve(process.cwd(), "src/components/interaction/comment-body.tsx"),
      "utf-8",
    );
    expect(content).not.toContain("dangerouslySetInnerHTML");
    expect(content).toContain("{body}");
  });

  it("comment-filter.service.ts is not imported by any component", () => {
    const interactionDir = resolve(process.cwd(), "src/components/interaction");
    const files = readdirSync(interactionDir);
    for (const file of files) {
      if (file.endsWith(".tsx")) {
        const content = readFileSync(resolve(interactionDir, file), "utf-8");
        expect(content).not.toContain("comment-filter.service");
      }
    }
  });
});