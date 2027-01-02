import { defineConfig, devices } from '@playwright/test';

// Audit suite config. SAFETY: this suite creates accounts and submits forms, so it must only ever run against a
// throwaway local app (see .github/workflows/audit-e2e.yml). Anything that is not localhost is refused.
const baseURL = process.env.AUDIT_BASE_URL ?? 'http://localhost:3100';
if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(baseURL)) {
  throw new Error(`audit e2e refuses to run against non-local baseURL: ${baseURL}`);
}

export default defineConfig({
  testDir: './e2e-audit',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60000,
  reporter: [['list'], ['html', { open: 'never' }], ['json', { outputFile: 'audit-results/results.json' }]],
  outputDir: 'audit-results/artifacts',
  use: { baseURL, trace: 'on', screenshot: 'on', video: 'off' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
