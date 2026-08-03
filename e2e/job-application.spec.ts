import { test, expect } from '@playwright/test';
import { TEST_JOB_TITLE, TEST_JOB_APPLY_URL } from './helpers/constants';

// Job Application (BLOCKERS.md #247) — this app has no in-app
// application form. Confirmed by reading /jobs/[id]/page.tsx and
// components/jobs/apply-tracking-link.tsx directly: `job.applyMethod`
// is one of 'external_url' | 'email' | 'internal', and the 'internal'
// branch's own real copy reads "In-app applications aren't available
// yet — check back soon." There is no `input[type=file]` resume-upload
// apply flow to test here, so this spec tests what's real instead: the
// external-apply link (opens the poster's own `applyUrl` in a new tab)
// and its fire-and-forget click-tracking mutation
// (`jobs.trackApplyClick`). The job used here is the synthetic
// `external_url` job e2e/global-setup.ts inserts (production currently
// has zero real published jobs — confirmed via a direct psql count
// before writing this suite).
test.describe('Job application', () => {
  test('jobs board lists the real published job', async ({ page }) => {
    await page.goto('/jobs');
    await expect(page.getByRole('heading', { name: 'Jobs Board' })).toBeVisible();
    await expect(page.getByText(TEST_JOB_TITLE)).toBeVisible();
  });

  test('external apply link opens the real apply URL and fires click tracking', async ({ page, context }) => {
    await page.goto('/jobs');
    await page.getByText(TEST_JOB_TITLE).click();
    await expect(page).toHaveURL(/\/jobs\/[0-9a-f-]+/);
    await expect(page.getByRole('heading', { name: TEST_JOB_TITLE })).toBeVisible();

    const applyLink = page.getByRole('link', { name: 'Apply externally' });
    await expect(applyLink).toBeVisible();
    await expect(applyLink).toHaveAttribute('href', TEST_JOB_APPLY_URL);
    await expect(applyLink).toHaveAttribute('target', '_blank');

    const trackingRequest = page.waitForRequest((req) => req.url().includes('trackApplyClick') && req.method() === 'POST');
    const [newPage] = await Promise.all([context.waitForEvent('page'), applyLink.click()]);
    await trackingRequest;
    await newPage.close();
  });
});
