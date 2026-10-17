import { defineConfig } from "vitest/config";
import { resolve } from "node:path";

/**
 * EdgeFlow — Vitest Configuration
 *
 * Keeps config loading simple: no app aliases imported here, explicit alias
 * mapping for test files, and the forks pool for stable Prisma/Node behavior.
 */
export default defineConfig({
  test: {
    pool: "forks",
    globals: true,
    environment: "node",
    include: ["tests/**/*.test.ts", "src/**/*.test.ts"],
    exclude: ["node_modules/**", ".next/**", "dist/**", "prisma/**", "scripts/**"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json-summary"],
      include: [
        "src/lib/money/**/*.ts",
        "src/lib/academy/**/*.ts",
        "src/lib/mental-edge/**/*.ts",
        "src/lib/tax/**/*.ts",
      ],
      exclude: ["src/lib/db/**", "**/*.d.ts", "**/types.ts"],
    },
    testTimeout: 15000,
    hookTimeout: 15000,
  },
  resolve: {
    alias: {
      "@": resolve(__dirname, "src"),
    },
  },
});
