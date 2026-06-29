import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": new URL("./src", import.meta.url).pathname,
    },
  },
  // Match the app's automatic JSX runtime so components that don't import React
  // (the project convention) render under jsdom component tests.
  esbuild: { jsx: "automatic" },
  test: {
    environment: "node",
    globals: true,
    passWithNoTests: true,
    exclude: ["**/node_modules/**", "**/.next/**", "**/e2e/**"],
  },
});
