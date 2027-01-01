const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");
const fs = require("fs");

const config = getDefaultConfig(__dirname);

// ── Shared listing module resolution ──────────────────────────────
// Allows `import { ... } from "@listing-shared/index"` from mobile.
// The shared/ dir lives at the repo root (sibling of mobile/).
const sharedRoot = path.resolve(__dirname, "..", "shared");

// Watch the shared dir so changes trigger rebuilds.
config.watchFolders = [sharedRoot];

// When resolving bare imports (e.g. "zod", "react") from files inside shared/,
// Metro looks for node_modules relative to the importing file. shared/ has no
// node_modules of its own, so point Metro at mobile/node_modules explicitly.
config.resolver.nodeModulesPaths = [
  path.resolve(__dirname, "node_modules"),
];

// Extensions Metro understands for TS/JS source files, in priority order.
const SOURCE_EXTENSIONS = [".ts", ".tsx", ".js", ".jsx", ".json"];

// Resolve a path that may omit its extension by probing common extensions.
// Returns the first matching file path, or null if none exist.
function resolveWithExtension(filePath) {
  // If the path already has a resolvable extension, use it directly.
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    return filePath;
  }
  for (const ext of SOURCE_EXTENSIONS) {
    const withExt = filePath + ext;
    if (fs.existsSync(withExt) && fs.statSync(withExt).isFile()) {
      return withExt;
    }
  }
  return null;
}

// Map the @listing-shared/* alias to the shared/listing/ dir at bundle time.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName.startsWith("@listing-shared/")) {
    const subPath = moduleName.slice("@listing-shared/".length);
    const basePath = path.resolve(sharedRoot, "listing", subPath);
    const resolvedPath = resolveWithExtension(basePath);
    if (resolvedPath === null) {
      throw new Error(
        `@listing-shared: cannot resolve "${moduleName}" — no file at ${basePath}` +
          ` (tried extensions: ${SOURCE_EXTENSIONS.join(", ")})`
      );
    }
    return {
      filePath: resolvedPath,
      type: "sourceFile",
    };
  }
  // Fall back to Metro's default resolver from the context.
  return context.resolveRequest(context, moduleName, platform);
};
// ── End shared listing module resolution ──────────────────────────

module.exports = config;