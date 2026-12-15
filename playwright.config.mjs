import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.PORTFOLIO_TEST_PORT ?? 4321);
const baseURL = `http://localhost:${port}`;

// Smoke test against the built site. Run `bun run build` first.
export default defineConfig({
  testDir: 'tests/e2e',
  reporter: 'list',
  use: { baseURL, ...devices['Desktop Firefox'] },
  projects: [{ name: 'firefox' }],
  webServer: {
    command: `node scripts/serve-dist.mjs ${port}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
});
