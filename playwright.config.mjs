import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.mjs",
  use: { ...devices["iPhone 13"], browserName: "chromium", baseURL: "http://localhost:4173" },
  webServer: { command: "python3 -m http.server 4173", port: 4173, reuseExistingServer: true },
});
