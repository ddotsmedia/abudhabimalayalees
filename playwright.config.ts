import 'dotenv/config';
import { defineConfig, devices } from '@playwright/test';

// Playwright E2E Testing (BLOCKERS.md #247) — architectural decision,
// documented in full in PROMPTS.md's own entry: this app has no
// separate test/staging database. `DATABASE_URL` in `.env` is the only
// one that exists — the same native Postgres cluster every environment,
// including `pnpm dev`, connects to (see MEMORY.md's own note on the
// native-Postgres-cluster migration). Running the brief's own assumed
// `webServer: { command: 'pnpm dev' }` would therefore touch the exact
// same production data a "local" target implies is safely separate —
// there is no safer local mode here. So this config points directly at
// the real live domain (matching every prior verification phase's own
// established "test the real deployed app with careful synthetic data +
// guaranteed cleanup" pattern) and deliberately omits `webServer` — PM2's
// `adm-web` already owns port 3000 on this shared VPS, and spinning up a
// second Next.js dev server here would both duplicate that process and
// still hit the same DB anyway. Every spec that creates real data tags
// it (`PLAYWRIGHT-TEST-` business/job names,
// `playwright-test-<tag>-<timestamp>@example.com` accounts) and deletes
// it itself afterward — see e2e/helpers/db.ts — on top of the global
// setup/teardown fixtures in e2e/global-setup.ts / e2e/global-teardown.ts.
export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  globalTeardown: './e2e/global-teardown.ts',
  // Sequential on purpose — see the retries comment below, and because
  // globalSetup's synthetic job/business are shared read-only fixtures
  // the search/job-application specs both read; there's no reason to
  // add parallel-worker complexity for 5 spec files on a shared VPS.
  fullyParallel: false,
  workers: 1,
  // Retries are OFF on purpose, not an oversight: /register enforces a
  // real 3-signups-per-hour-per-IP limit (src/lib/auth.ts's
  // `checkConfigurableRateLimit('register', ...)`). A retried signup
  // test would burn a second real slot from this VPS's own IP for what
  // might just be a flaky network blip, not a real bug — see PROMPTS.md.
  retries: 0,
  reporter: [['list']],
  timeout: 45000,
  use: {
    baseURL: 'https://abudhabimalayalees.com',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 5'] },
      // Scoped to the read-only specs only. Running the account-creating
      // specs (professional-registration / business-registration) a
      // second time under this project would double the real signups
      // consumed against the same 3/hour/IP limit for zero extra
      // coverage — see this file's own retries comment. Chromium desktop
      // + Chromium-based mobile emulation is the honest, scaled-down
      // matrix for this task; Firefox/WebKit were skipped to keep this
      // shared VPS's package footprint minimal, per the task's own
      // instruction — see PROMPTS.md.
      testMatch: ['job-application.spec.ts', 'search-filter.spec.ts'],
    },
  ],
});
