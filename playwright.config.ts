import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/browser",
  workers: 1,
  use: {
    baseURL: process.env.DEMO_URL ?? "http://127.0.0.1:4173/",
    channel: process.env.CHROME === "1" ? "chrome" : undefined,
    trace: "retain-on-failure",
  },
  webServer: process.env.DEMO_URL
    ? undefined
    : {
        command: "npm run preview -- --host 127.0.0.1 --port 4173 --strictPort",
        url: "http://127.0.0.1:4173",
        reuseExistingServer: false,
      },
});
