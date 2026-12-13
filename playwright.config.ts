import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

const FE_PORT = Number(process.env.E2E_FE_PORT || 3100);
const BE_PORT = Number(process.env.E2E_BE_PORT || 4100);
const BASE_URL = process.env.E2E_BASE_URL || `http://localhost:${FE_PORT}`;
const TEST_DB_URL =
  process.env.DATABASE_URL_TEST ||
  "postgresql://postgres:postgres@localhost:5432/lemonade_test?schema=public";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: {
    timeout: 12_000,
  },
  outputDir: "test-results/playwright-artifacts",
  reporter: [["list"], ["html", { outputFolder: "playwright-report", open: "never" }]],
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: [
    {
      command: "npx.cmd tsx src/server.ts",
      cwd: path.resolve(__dirname, "../be"),
      url: `http://localhost:${BE_PORT}/api/health`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        PORT: String(BE_PORT),
        NODE_ENV: "test",
        DATABASE_URL: TEST_DB_URL,
        DIRECT_URL: TEST_DB_URL,
        DATABASE_URL_TEST: TEST_DB_URL,
        CORS_ORIGINS: BASE_URL,
        PAYMENT_MODE: "SANDBOX",
        ENABLE_PAYMENT_SIMULATOR: "true",
        SIMULATOR_API_KEY: process.env.SIMULATOR_API_KEY || "e2e-sim-key",
        CRON_SECRET: process.env.CRON_SECRET || "e2e-cron-key",
      },
    },
    {
      command: `npx.cmd next dev -p ${FE_PORT}`,
      cwd: __dirname,
      url: BASE_URL,
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        NEXT_PUBLIC_API_URL: `http://localhost:${BE_PORT}/api`,
        NEXT_PUBLIC_SITE_URL: BASE_URL,
        BACKEND_API_URL: `http://localhost:${BE_PORT}/api`,
        SIMULATOR_API_KEY: process.env.SIMULATOR_API_KEY || "e2e-sim-key",
      },
    },
  ],
});
