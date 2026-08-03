import 'dotenv/config';
import { insertSyntheticJob, insertSyntheticBusiness } from './helpers/db';
import { ADMIN_USER_ID, TEST_JOB_TITLE, TEST_JOB_COMPANY, TEST_JOB_APPLY_URL, TEST_SEARCH_BUSINESS_NAME } from './helpers/constants';

// job-application.spec.ts and search-filter.spec.ts each need at least
// one real *published* job/business to click into or search for.
// Production currently has zero of either (confirmed via a direct
// `psql -h 127.0.0.1 -p 5438` count before writing this suite — the
// native-Postgres-cluster migration wiped prior data, per MEMORY.md's
// own note). This mirrors the exact "throwaway script inserts one
// synthetic published row, confirms it, deletes it afterward" pattern
// this project's own prior phases already established for jobs/events
// (BLOCKERS.md #244) — just wired into Playwright's own
// globalSetup/globalTeardown hooks instead of a manual pre/post script,
// and posted/owned by the one real admin account that already exists
// rather than inventing a synthetic poster.
export default async function globalSetup(): Promise<void> {
  await insertSyntheticJob({
    posterId: ADMIN_USER_ID,
    title: TEST_JOB_TITLE,
    company: TEST_JOB_COMPANY,
    description:
      'Synthetic job posting created by the Playwright E2E suite (BLOCKERS.md #247) for the search & job-application specs. Safe to ignore — deleted automatically by e2e/global-teardown.ts after the suite runs.',
    applyUrl: TEST_JOB_APPLY_URL,
  });

  await insertSyntheticBusiness({
    ownerId: ADMIN_USER_ID,
    name: TEST_SEARCH_BUSINESS_NAME,
    area: 'Khalifa City',
    address: 'Synthetic address created by the Playwright E2E suite (BLOCKERS.md #247) — deleted automatically after the suite runs.',
  });
}
