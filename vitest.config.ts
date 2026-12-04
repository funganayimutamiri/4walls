import { defineConfig } from "vitest/config";

// Sim tests run in plain Node: the crowd sim must never need a DOM.
export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
