import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  workers: 1,
  timeout: 100_000,
  use: { baseURL: "http://127.0.0.1:8732", reducedMotion: "reduce" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 },
      launchOptions: { args: ["--enable-unsafe-swiftshader"] } } },
    { name: "mobile", use: devices["iPhone 13"] },
  ],
});
