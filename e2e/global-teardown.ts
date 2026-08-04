import 'dotenv/config';
import { cleanupTestJobsByTitle, cleanupTestBusinessesByName, cleanupTestClassifiedsByTitle } from './helpers/db';
import { TEST_JOB_TITLE_PREFIX, TEST_BUSINESS_NAME_PREFIX, TEST_CLASSIFIED_TITLE_PREFIX } from './helpers/constants';

// Deletes the two globally-seeded fixture rows from global-setup.ts.
// Individual specs that create their own account/business/classified
// (professional-registration.spec.ts, business-registration.spec.ts,
// account-lifecycle.spec.ts) clean those up themselves in their own
// `test.afterAll`/`finally` blocks — this only covers the shared
// read-only fixtures every worker reads from. Matches by the same
// `PLAYWRIGHT-TEST-` prefix every spec's own synthetic rows use, so this
// also acts as a final safety-net sweep for anything a failed test's own
// cleanup didn't reach.
export default async function globalTeardown(): Promise<void> {
  await cleanupTestJobsByTitle(TEST_JOB_TITLE_PREFIX);
  await cleanupTestBusinessesByName(TEST_BUSINESS_NAME_PREFIX);
  await cleanupTestClassifiedsByTitle(TEST_CLASSIFIED_TITLE_PREFIX);
}
