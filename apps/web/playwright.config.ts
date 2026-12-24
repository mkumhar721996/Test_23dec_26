import { defineConfig } from "@playwright/test";

const port = Number(process.env.E2E_PORT ?? 3100);
const apiPort = Number(process.env.E2E_API_PORT ?? 3101);

export default defineConfig({
  testDir: "./tests/e2e",
  reporter: "list",
  use: { baseURL: `http://127.0.0.1:${port}` },
  webServer: {
    command: `pnpm build && pnpm exec next start --hostname 127.0.0.1 --port ${port}`,
    url: `http://127.0.0.1:${port}`,
    env: { API_BASE_URL: `http://127.0.0.1:${apiPort}` },
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
  },
});
