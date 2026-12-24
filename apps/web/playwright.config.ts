import { defineConfig } from "@playwright/test";

const port = Number(process.env.E2E_PORT ?? 3100);
const apiPort = Number(process.env.E2E_API_PORT ?? 3101);

export default defineConfig({
  testDir: "./tests/e2e",
  reporter: "list",
  use: { baseURL: `http://127.0.0.1:${port}` },
  webServer: [
    {
      command: "node tests/e2e/support/mock-api.mjs",
      url: `http://127.0.0.1:${apiPort}/search?q=ping`,
      reuseExistingServer: !process.env.CI,
      env: { E2E_API_PORT: String(apiPort) },
    },
    {
      command: `pnpm build && pnpm exec next start --hostname 127.0.0.1 --port ${port}`,
      url: `http://127.0.0.1:${port}`,
      reuseExistingServer: !process.env.CI,
      timeout: 240_000,
      env: { API_BASE_URL: `http://127.0.0.1:${apiPort}` },
    },
  ],
});
