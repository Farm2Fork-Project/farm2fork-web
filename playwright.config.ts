import { existsSync } from "node:fs";
import { defineConfig } from "@playwright/test";

// Local QA only. The stack is started by farm2fork-backend/run-local-qa.sh.
const brave = "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser";
const executablePath = process.env.F2F_BROWSER || (existsSync(brave) ? brave : undefined);

export default defineConfig({
  testDir: "./e2e",
  // F2F_LAYOUT=1 runs the slow screen-size and language sweep instead.
  testMatch: process.env.F2F_LAYOUT ? "layout.sweep.ts" : "**/*.pw.ts",
  // One database behind the stack, so files run one at a time.
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  outputDir: "./e2e-results",
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:3101",
    launchOptions: { executablePath },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
});
