import { defineConfig, devices } from '@playwright/test';

// Re-audit crawler config. READ-ONLY crawl of a throwaway local app (see .github/workflows/reaudit.yml).
const baseURL = process.env.AUDIT_BASE_URL ?? 'http://localhost:3100';
if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(baseURL)) throw new Error(`re-audit refuses non-local baseURL: ${baseURL}`);

export default defineConfig({
  testDir: './e2e-reaudit',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 100 * 60 * 1000,
  reporter: [['list']],
  outputDir: 'audit-results/reaudit-artifacts',
  use: { baseURL },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
