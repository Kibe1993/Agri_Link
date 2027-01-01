import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@listing-shared": path.resolve(__dirname, "./shared/listing"),
    },
  },
  test: {
    environment: "node",
    include: [
      "tests/**/*.test.ts",
    ],
    globals: true,
  },
});