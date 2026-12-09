// vitest.config.ts
import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      // "server-only" is a Next.js build-time marker package; stub it so
      // service modules can be imported directly by the contract tests.
      "server-only": path.resolve(__dirname, "./tests/stubs/server-only.ts"),
    },
  },
  test: {
    environment: "node",
    // v1.1.0: lib/__tests__ added (consent engine). engine tests remain the
    // bulk; any new pure module with tests goes in its own __tests__ dir.
    include: [
      "src/engine/__tests__/**/*.test.ts",
      "src/lib/__tests__/**/*.test.ts",
    ],
    globals: true,
  },
});
