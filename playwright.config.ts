import { defineConfig, devices } from "@playwright/test";

/**
 * Unit tests (tests/unit) run in Node. Browser tests (tests/e2e) run against a production build
 * served by `next start`: run `npm run build` first. Ad hosts are blocked in every browser test
 * so results reflect Convero's own code and never touch live ads.
 */
const PORT = Number(process.env.PORT ?? 3100);
/** Set BASE_URL to test a deployed site instead, e.g. BASE_URL=https://convero-amber.vercel.app. */
const BASE_URL = process.env.BASE_URL;

export default defineConfig({
  testDir: "tests",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : [["list"]],
  use: {
    baseURL: BASE_URL ?? `http://localhost:${PORT}`,
    trace: "off",
    acceptDownloads: true,
  },
  webServer: BASE_URL ? undefined : {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/robots.txt`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
  projects: [
    { name: "unit", testDir: "tests/unit" },
    { name: "chromium", testDir: "tests/e2e", testIgnore: /mobile\.spec\.ts/, use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", testDir: "tests/e2e", testIgnore: /mobile\.spec\.ts/, use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", testDir: "tests/e2e", testIgnore: /mobile\.spec\.ts/, use: { ...devices["Desktop Safari"] } },
    { name: "mobile-chromium", testDir: "tests/e2e", testMatch: /mobile\.spec\.ts/, use: { ...devices["Pixel 7"] } },
    { name: "mobile-webkit", testDir: "tests/e2e", testMatch: /mobile\.spec\.ts/, use: { ...devices["iPhone 15"] } },
  ],
});
