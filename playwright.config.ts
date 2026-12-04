import { defineConfig, devices } from "@playwright/test";

// The program desktop has no internet, so Playwright can't download its own
// Chromium there. Point CHROME_PATH at an installed Chrome or Chromium instead.
const executablePath = process.env.CHROME_PATH;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  retries: 0,
  reporter: "list",
  use: {
    baseURL: "http://localhost:5173",
    launchOptions: executablePath ? { executablePath } : {},
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 } },
    },
  ],
  webServer: {
    command: "pnpm dev",
    url: "http://localhost:5173",
    reuseExistingServer: true,
    timeout: 30_000,
  },
});
