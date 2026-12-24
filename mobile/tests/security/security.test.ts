import * as fs from "fs";
import * as path from "path";

const MOBILE_ROOT = path.resolve(__dirname, "../../");
const FORBIDDEN_ENV_VARS = [
  "SUPABASE_SERVICE_ROLE_KEY",
  "CLERK_SECRET_KEY",
  "DARAJA_CONSUMER_KEY",
  "DARAJA_CONSUMER_SECRET",
  "DARAJA_PASSKEY",
  "DARAJA_SHORTCODE",
  "CLOUDINARY_API_SECRET",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
];

function getAllSourceFiles(root: string, exts: string[]): string[] {
  const results: string[] = [];
  const excludeDirs = ["node_modules", ".expo", "coverage", "e2e", ".maestro"];

  function walk(dir: string) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!excludeDirs.includes(entry.name)) {
          walk(fullPath);
        }
      } else if (exts.some((ext) => entry.name.endsWith(ext))) {
        results.push(fullPath);
      }
    }
  }

  walk(root);
  return results;
}

describe("security regression", () => {
  const sourceFiles = getAllSourceFiles(MOBILE_ROOT, [".ts", ".tsx", ".js", ".json"]);

  describe("no server-only env vars in mobile bundle", () => {
    for (const forbiddenVar of FORBIDDEN_ENV_VARS) {
      it(`does not reference ${forbiddenVar}`, () => {
        for (const filePath of sourceFiles) {
          if (filePath.includes("security.test.ts")) continue;
          const content = fs.readFileSync(filePath, "utf-8");
          expect(content).not.toContain(forbiddenVar);
        }
      });
    }
  });

  describe("no status: 'active' in create/update payloads", () => {
    it("no service file sends status: 'active' in a payload", () => {
      const dangerousPatterns = [
        /status\s*:\s*["']active["']/,
        /status\s*=\s*["']active["']/,
      ];
      const serviceFiles = sourceFiles.filter(
        (f) => f.includes("/services/") || f.includes("\\services\\"),
      );

      for (const filePath of serviceFiles) {
        const content = fs.readFileSync(filePath, "utf-8");
        for (const pattern of dangerousPatterns) {
          expect({
            file: path.relative(MOBILE_ROOT, filePath),
            match: content.match(pattern)?.[0],
          }).toMatchObject({ match: undefined });
        }
      }
    });
  });

  describe("no client-side payment confirmation", () => {
    it("no service file calls a payment confirm endpoint", () => {
      const dangerousPatterns = [
        /payments\/confirm/,
      ];
      const serviceFiles = sourceFiles.filter(
        (f) => f.includes("/services/") || f.includes("\\services\\"),
      );

      for (const filePath of serviceFiles) {
        const content = fs.readFileSync(filePath, "utf-8");
        for (const pattern of dangerousPatterns) {
          expect({
            file: path.relative(MOBILE_ROOT, filePath),
            match: content.match(pattern)?.[0],
          }).toMatchObject({ match: undefined });
        }
      }
    });
  });

  describe("no admin UI based on client-side role", () => {
    it("no component file checks role === 'admin' for UI rendering", () => {
      const dangerousPatterns = [
        /role\s*===?\s*["']admin["']/,
        /role\s*===?\s*["']superadmin["']/,
      ];
      const componentFiles = sourceFiles.filter(
        (f) => f.includes("/components/") || f.includes("\\components\\") || f.includes("/app/") || f.includes("\\app\\"),
      );

      for (const filePath of componentFiles) {
        if (filePath.includes("security.test.ts")) continue;
        const content = fs.readFileSync(filePath, "utf-8");
        for (const pattern of dangerousPatterns) {
          expect({
            file: path.relative(MOBILE_ROOT, filePath),
            match: content.match(pattern)?.[0],
          }).toMatchObject({ match: undefined });
        }
      }
    });
  });

  describe("no secrets in package.json", () => {
    it("package.json has no secret values", () => {
      const pkgPath = path.join(MOBILE_ROOT, "package.json");
      const content = fs.readFileSync(pkgPath, "utf-8");
      const secretPatterns = [
        /sk_live_/,
        /sk_test_[a-zA-Z0-9]{20,}/,
        /[a-f0-9]{40,}/,
      ];
      for (const pattern of secretPatterns) {
        expect(content.match(pattern)?.[0] ?? null).toBeNull();
      }
    });
  });
});