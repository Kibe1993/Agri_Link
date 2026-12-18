import { readdir, readFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";

const APP_DIR = join(process.cwd(), "src", "app");
const SRC_DIR = join(process.cwd(), "src");
const ROUTES_FILE = join(process.cwd(), "src", "lib", "routes.ts");
const KNOWN_PREFIXES = ["/dashboard", "/listings", "/sellers"];

async function walk(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walk(fullPath)));
    } else {
      files.push(fullPath);
    }
  }
  return files;
}

function filePathToRoute(filePath: string): string | null {
  const rel = relative(APP_DIR, filePath).split(sep).join("/");

  if (
    !rel.endsWith("/page.tsx") &&
    !rel.endsWith("/page.ts") &&
    !rel.endsWith("/route.ts") &&
    !rel.endsWith("/route.tsx")
  ) {
    return null;
  }

  let route = rel.replace(/\/(page|route)\.(tsx|ts)$/, "");

  if (route === "") return "/";

  route = route.replace(/\([^)]+\)/g, "");
  route = route.replace(/\/+/g, "/").replace(/^\/+/, "").replace(/\/+$/, "");

  if (route === "") return "/";

  route = route.replace(/\[\[\.\.\.([^\]]+)\]\]/g, ":$1?");
  route = route.replace(/\[\.\.\.([^\]]+)\]/g, ":$1+");
  route = route.replace(/\[([^\]]+)\]/g, ":$1");

  return "/" + route;
}

function matchesRoute(path: string, routePattern: string): boolean {
  const pathSegments = path.split("/").filter(Boolean);
  const patternSegments = routePattern.split("/").filter(Boolean);

  let pi = 0;
  let si = 0;

  while (pi < patternSegments.length) {
    const pattern = patternSegments[pi];
    if (!pattern) return false;

    if (pattern.startsWith(":") && pattern.endsWith("?")) {
      return true;
    }

    if (pattern.startsWith(":") && pattern.endsWith("+")) {
      return si < pathSegments.length;
    }

    if (si >= pathSegments.length) {
      return false;
    }

    if (pattern.startsWith(":")) {
      pi++;
      si++;
      continue;
    }

    const pathSeg = pathSegments[si];
    if (pattern !== pathSeg) return false;
    pi++;
    si++;
  }

  return si === pathSegments.length;
}

async function main(): Promise<void> {
  const appFiles = await walk(APP_DIR);
  const routePatterns: string[] = [];
  for (const file of appFiles) {
    const route = filePathToRoute(file);
    if (route) routePatterns.push(route);
  }

  console.log(`Found ${routePatterns.length} routes:`);
  for (const route of routePatterns.sort()) {
    console.log(`  ${route}`);
  }

  const srcFiles = (await walk(SRC_DIR)).filter(
    (f) =>
      (f.endsWith(".tsx") || f.endsWith(".ts")) &&
      f !== ROUTES_FILE,
  );

  const invalidLinks: Array<{ file: string; line: number; path: string }> = [];
  const linkRegex = /["'`](\/[a-zA-Z0-9/_.-]+)["'`]/g;
  const staticAssetRegex =
    /\.(css|png|jpg|jpeg|gif|webp|avif|svg|js|ico|json|woff|woff2|ttf|eot|mp4|webm|mp3|pdf|zip)$/;

  for (const file of srcFiles) {
    const content = await readFile(file, "utf-8");
    const lines = content.split("\n");

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!line) continue;
      const trimmed = line.trim();

      if (
        trimmed.startsWith("import ") ||
        trimmed.startsWith("//") ||
        trimmed.startsWith("*") ||
        trimmed.startsWith("/*")
      ) {
        continue;
      }

      const isApiClientCall = trimmed.includes("apiClient.");
      let match: RegExpExecArray | null;
      linkRegex.lastIndex = 0;
      while ((match = linkRegex.exec(line)) !== null) {
        const rawPath = match[1];
        if (!rawPath) continue;
        const path = rawPath.split("?")[0]?.split("#")[0];
        if (!path) continue;

        if (path === "/" || path.endsWith("/")) continue;
        if (staticAssetRegex.test(path)) continue;
        if (KNOWN_PREFIXES.includes(path)) continue;
        if (KNOWN_PREFIXES.some((prefix) => path.startsWith(prefix))) {
          continue;
        }
        if (routePatterns.some((pattern) => matchesRoute(path, pattern))) {
          continue;
        }
        if (isApiClientCall) {
          const apiPath = `/api${path}`;
          if (routePatterns.some((pattern) => matchesRoute(apiPath, pattern))) {
            continue;
          }
        }

        invalidLinks.push({
          file: relative(process.cwd(), file).split(sep).join("/"),
          line: i + 1,
          path,
        });
      }
    }
  }

  if (invalidLinks.length > 0) {
    console.error(`\nFound ${invalidLinks.length} invalid link(s):`);
    for (const { file, line, path } of invalidLinks) {
      console.error(`  ${file}:${line} -> "${path}"`);
    }
    process.exit(1);
  } else {
    console.log("\nAll links valid.");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});