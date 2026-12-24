import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  // The style sheets of the designs are read as text, so they must not be left out.
  // Loading the AI library takes a while on a busy laptop.
  test: { include: ["tests/**/*.test.ts", "tests/**/*.test.tsx"], css: true, testTimeout: 30_000 },
});
