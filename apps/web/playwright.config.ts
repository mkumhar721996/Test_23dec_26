import { defineConfig } from "@playwright/test";

const port = Number(process.env.E2E_PORT ?? 3100);
const apiPort = 3101;

export default defineConfig({
  testDir: "./tests/e2e",
  reporter: "list",
  use: { baseURL: `http://127.0.0.1:${port}` },
  webServer: [
    {
      // Needs DATABASE_URL pointing at a local, disposable PostgreSQL (ADR-0007): it migrates and seeds e2e products.
      command:
        "cd ../api && pnpm build && pnpm build:scripts && node dist-scripts/migrate.js && node dist-scripts/seed-e2e.js && node dist/main.js",
      env: { PORT: String(apiPort), DATABASE_URL: process.env.DATABASE_URL ?? "" },
      url: `http://127.0.0.1:${apiPort}/categories`,
      reuseExistingServer: !process.env.CI,
      timeout: 240_000,
    },
    {
      command: `pnpm build && pnpm exec next start --hostname 127.0.0.1 --port ${port}`,
      env: { COMMERCE_API_URL: `http://127.0.0.1:${apiPort}` },
      url: `http://127.0.0.1:${port}`,
      reuseExistingServer: !process.env.CI,
      timeout: 240_000,
    },
  ],
});
