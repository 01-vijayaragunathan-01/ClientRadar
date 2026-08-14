import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end configuration.
 *
 * Playwright starts both halves of the application itself, so a single command
 * reproduces the whole stack. The API is started against a dedicated SQLite file
 * (prisma/e2e.db) with NODE_ENV=test — never against Turso, which holds real
 * accounts and leads. `tests/e2e/global-setup.ts` creates that file's schema.
 */
export default defineConfig({
  testDir: './tests/e2e',
  globalSetup: './tests/e2e/global-setup.ts',

  // Each spec creates its own account, so tests are independent by design.
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,

  // One worker, deliberately. Every test writes to the same SQLite file, and
  // SQLite permits a single writer at a time — registration also runs bcrypt at
  // cost 12, so parallel workers queued behind each other's write locks until
  // the client's 10s timeout fired. The symptom was "The request timed out" on
  // registration, which looks like an application fault and is not one.
  workers: 1,

  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list'], ['html', { open: 'never' }]],

  timeout: 45_000,
  expect: { timeout: 10_000 },

  use: {
    baseURL: 'http://localhost:5174',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],

  webServer: [
    {
      // Port 4001 and a separate database keep an E2E run from colliding with a
      // development server the author may already have open on 4000.
      command: 'npm --prefix server run dev',
      port: 4001,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      stdout: 'pipe',
      stderr: 'pipe',
      env: {
        NODE_ENV: 'test',
        PORT: '4001',
        DATABASE_URL: 'file:./prisma/e2e.db',
        AUTH_SECRET: 'e2e-secret-not-used-anywhere-else-0123456789abcdef',
        FRONTEND_URL: 'http://localhost:5174',
        ADMIN_EMAILS: 'admin@clientradar.test',
        // Cleared so no test can spend real API quota or depend on a third
        // party being up. The AI path falls back to its keyword parser.
        OPENROUTER_API_KEY: '',
        YOUTUBE_API_KEY: '',
        TURSO_AUTH_TOKEN: '',
      },
    },
    {
      command: 'npm --prefix client run dev -- --port 5174 --strictPort',
      port: 5174,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      stdout: 'pipe',
      stderr: 'pipe',
      env: {
        VITE_API_URL: 'http://localhost:4001/api',
      },
    },
  ],
});
