// Shared tags for every piece of synthetic data this E2E suite creates
// against the real live domain (see playwright.config.ts's own comment
// on why there's no separate test DB to isolate this from). Every
// helper in db.ts matches on these same prefixes, so a partial test
// failure never leaves an untaggable orphan row behind.
export const TEST_EMAIL_PREFIX = 'playwright-test-';
export const TEST_BUSINESS_NAME_PREFIX = 'PLAYWRIGHT-TEST-';
export const TEST_JOB_TITLE_PREFIX = 'PLAYWRIGHT-TEST-';
export const TEST_CLASSIFIED_TITLE_PREFIX = 'PLAYWRIGHT-TEST-';

// The one real admin account already confirmed to exist in production
// (admin@abudhabimalayalees.com — see BLOCKERS.md's admin-verification-
// gap entries and PROMPTS.md's own entry for this phase). Used only as
// the required `posterId`/`ownerId` FK owner for the two throwaway
// fixture rows global-setup.ts creates and global-teardown.ts deletes;
// this suite never logs into or otherwise touches that account itself.
export const ADMIN_USER_ID = 'vbmZt73IrugN5XJCW3OHjzOSSgEAaVkL';

export const TEST_JOB_TITLE = `${TEST_JOB_TITLE_PREFIX}QA Automation Engineer`;
export const TEST_JOB_COMPANY = `${TEST_JOB_TITLE_PREFIX}Co`;
export const TEST_JOB_APPLY_URL = 'https://example.com/playwright-test-apply';

export const TEST_SEARCH_BUSINESS_NAME = `${TEST_BUSINESS_NAME_PREFIX}Search Business`;

export function uniqueTestEmail(tag: string): string {
  return `${TEST_EMAIL_PREFIX}${tag}-${Date.now()}@example.com`;
}
