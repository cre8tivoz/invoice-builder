import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 90_000,
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:5183',
    trace: 'retain-on-failure',
    ...devices['Desktop Chrome']
  },
  webServer: [
    {
      // Build every workspace once, then run the server WITHOUT watch mode.
      // Watch mode restarts the server mid-run when tsc rebuilds contracts/core
      // dists, which races the health check and kills the first test request
      // (ECONNREFUSED). Also build:pdf first: the renderer imports
      // @invoice-builder/pdf/formatFunctions, and a fresh clone has no pdf dist.
      command:
        'npm run build:pdf && npm run build:core && npm run build:migrations && npx tsx apps/server/main.ts',
      url: 'http://127.0.0.1:3013/api/health',
      env: { PORT: '3013', FE_SERVER_URL: 'http://127.0.0.1:5183' },
      reuseExistingServer: true,
      timeout: 300_000
    },
    {
      command: 'npm run dev --workspace @invoice-builder/renderer -- --host 127.0.0.1 --port 5183',
      url: 'http://127.0.0.1:5183',
      env: { VITE_API_URL: 'http://127.0.0.1:3013' },
      reuseExistingServer: true,
      timeout: 300_000
    }
  ]
});
