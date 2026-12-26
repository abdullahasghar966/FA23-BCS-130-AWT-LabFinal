import { defineConfig, devices } from "@playwright/test";

const WEB = "http://localhost:3100";
const API = "http://localhost:4100";

// Starts its own API (in-memory data) and web app, on ports that do not clash with `npm run dev`.
export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  timeout: 30_000,
  reporter: "list",
  use: { ...devices["Desktop Chrome"], baseURL: WEB, trace: "retain-on-failure" },
  webServer: [
    {
      command: "node server.js",
      cwd: "../backend",
      url: `${API}/api/v1/health`,
      env: { PORT: "4100", DATABASE_URL: "", LOG_LEVEL: "warn" },
    },
    {
      command: "npm run build && npm run start -- -p 3100",
      url: `${WEB}/api/health`,
      timeout: 180_000,
      env: { API_BASE_URL: API, NEXTAUTH_URL: WEB, NEXTAUTH_SECRET: "e2e-tests-only", LOG_LEVEL: "warn" },
    },
  ],
});
