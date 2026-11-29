import { defineConfig, devices } from "@playwright/test";

// Jalankan: npm run e2e  (memakai Google Chrome yang terpasang; tidak perlu unduh browser).
// Jika server dev sudah berjalan di port lain: E2E_URL=http://localhost:3100 npm run e2e
const url = process.env.E2E_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  fullyParallel: false,
  use: { baseURL: url, ...devices["Pixel 7"], channel: "chrome", locale: "id-ID", screenshot: "only-on-failure" },
  webServer: process.env.E2E_URL ? undefined : { command: "npm run dev", url, reuseExistingServer: true, timeout: 120_000 },
});
