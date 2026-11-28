import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:3174";
const desktop = { width: 1440, height: 900 };
const iphone = devices["iPhone 13"];
const linuxCI = !!process.env.CI && process.platform === "linux";

export default defineConfig({
  testDir: "./tests/e2e",
  snapshotPathTemplate: "{testDir}/__screenshots__/{arg}{ext}",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers: 2,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL, reducedMotion: "reduce", screenshot: "only-on-failure", trace: "retain-on-failure" },
  projects: [
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"], viewport: desktop, launchOptions: { args: ["--enable-unsafe-swiftshader"] } } },
    { name: "desktop-firefox", use: { ...devices["Desktop Firefox"], viewport: desktop,
      // The Linux runner uses Xvfb so Firefox can initialize WebGL through X11.
      headless: !linuxCI,
      launchOptions: linuxCI ? { firefoxUserPrefs: { "webgl.force-enabled": true } } : undefined,
    } },
    { name: "desktop-webkit", use: { ...devices["Desktop Safari"], viewport: desktop } },
    { name: "android-chromium", use: { ...devices["Pixel 7"], launchOptions: { args: ["--enable-unsafe-swiftshader"] } } },
    { name: "iphone-webkit", use: iphone },
    { name: "small-mobile", use: { ...iphone, viewport: { width: 320, height: 568 } } },
    { name: "mobile-landscape", use: devices["iPhone 13 landscape"] },
  ],
  webServer: { command: "npm run start -- --hostname 127.0.0.1 --port 3174", url: baseURL },
});
