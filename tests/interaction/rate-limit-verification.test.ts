import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const ROUTE_FILES = [
  "src/app/api/offerings/[category]/[offeringId]/comments/route.ts",
  "src/app/api/offerings/[category]/[offeringId]/reaction/route.ts",
  "src/app/api/offerings/[category]/[offeringId]/share/route.ts",
  "src/app/api/comments/[commentId]/replies/route.ts",
  "src/app/api/comments/[commentId]/route.ts",
  "src/app/api/comments/[commentId]/reaction/route.ts",
  "src/app/api/comments/[commentId]/reports/route.ts",
  "src/app/api/admin/comments/reports/route.ts",
  "src/app/api/admin/comments/[commentId]/decision/route.ts",
];

const EXPECTED_CONFIGS: Record<string, string> = {
  "comments/route.ts": "COMMENT_CREATE",
  "reaction/route.ts": "REACTION_TOGGLE",
  "share/route.ts": "SHARE_EVENT",
  "replies/route.ts": "COMMENT_CREATE",
  "comments/[commentId]/route.ts": "COMMENT_EDIT",
  "[commentId]/reaction/route.ts": "REACTION_TOGGLE",
  "reports/route.ts": "COMMENT_REPORT",
  "admin/comments/reports/route.ts": "COMMENT_MODERATION",
  "decision/route.ts": "COMMENT_MODERATION",
};

describe("rate-limit verification — all interaction routes enforce correct config", () => {
  for (const file of ROUTE_FILES) {
    const key = Object.keys(EXPECTED_CONFIGS).find((k) => file.includes(k));
    const expectedConfig = key ? EXPECTED_CONFIGS[key] : null;

    it(`${file} calls enforceRateLimit${expectedConfig ? ` with ${expectedConfig}` : ""}`, () => {
      const content = readFileSync(resolve(process.cwd(), file), "utf-8");
      expect(content).toContain("enforceRateLimit");
      if (expectedConfig) {
        expect(content).toContain(`RATE_LIMIT_CONFIGS.${expectedConfig}`);
      }
    });
  }
});