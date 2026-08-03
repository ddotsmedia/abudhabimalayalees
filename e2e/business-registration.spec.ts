import { test, expect } from '@playwright/test';
import { cleanupTestAccountByEmail, cleanupTestBusinessesByName } from './helpers/db';
import { uniqueTestEmail, TEST_BUSINESS_NAME_PREFIX } from './helpers/constants';

// Business Registration (BLOCKERS.md #247) — `/business-register` is a
// real single scrollable-page form with a 2-SECTION `FormProgress`
// indicator ("Business Type & Category" / "Business Details &
// License"), not a paginated 7-step wizard. The "Advanced Business
// Registration Form, round 2" phase explicitly declined to fabricate
// step navigation for steps that don't exist (see BLOCKERS.md: "the
// real business-register-form.tsx has no step/wizard machinery at
// all"). After a successful `registerBusiness` call, the SAME page
// re-renders a real stack of settings cards (hours, locations,
// certifications, license upload, Review & Legal Agreement, etc.) below
// the new business — that's this spec's "settings-card follow-up," not
// a separate route. Category is picked from the real hierarchical
// `CategoryTreeSelect` (Food & Beverage > Restaurant > Italian is a real
// seeded Level-3 leaf, not invented).
test.describe('Business registration', () => {
  test('redirects an unauthenticated visitor to login', async ({ page }) => {
    await page.goto('/business-register');
    await expect(page).toHaveURL(/\/login\?redirect=%2Fbusiness-register/);
  });

  test('registers a real business through the real form and shows a settings-card follow-up', async ({ page }) => {
    // Real signup + real registerBusiness call — consumes one more of
    // this app's real 3-signups-per-hour-per-IP slots, on top of the one
    // professional-registration.spec.ts already uses. See
    // playwright.config.ts's own comment on why retries are off.
    test.slow();
    const email = uniqueTestEmail('business-owner');
    const businessName = `${TEST_BUSINESS_NAME_PREFIX}Biz ${Date.now()}`;

    try {
      // /business-register is server-side auth-gated (redirect() before
      // ever rendering the form — see that page's own code), so a real
      // session is needed first. Only Step 1 of /register is needed to
      // get one; this spec doesn't need to finish the professional
      // wizard too.
      await page.goto('/register');
      await page.getByRole('button', { name: 'Business Owner', exact: true }).click();
      await page.getByLabel('Full name').fill('Playwright Test Business Owner');
      await page.getByLabel('Email').fill(email);
      await page.getByLabel('Password').fill('PlaywrightTest123!');
      await page.getByRole('button', { name: 'Continue' }).click();
      await expect(page.getByText('Step 2 of 6')).toBeVisible({ timeout: 15000 });

      await page.goto('/business-register');
      await expect(page.getByRole('heading', { name: 'Register your business' })).toBeVisible();

      await page.getByLabel('Business name').fill(businessName);

      // Real hierarchical category tree (CategoryTreeSelect) — searched
      // and picked by a real seeded leaf.
      await page.getByPlaceholder('Search categories (e.g. pizza, salon, clinic)').fill('Italian');
      await page.getByRole('button', { name: 'Italian', exact: true }).click();

      await page.getByLabel('Area').fill('Khalifa City');
      await page.getByLabel('Street address').fill('Plot 1, Playwright Test Street, Abu Dhabi');

      await page.getByRole('button', { name: 'Register business', exact: true }).click();

      await expect(page.getByRole('heading', { name: businessName })).toBeVisible({ timeout: 15000 });
      // registerBusiness always inserts status:'draft' (see
      // src/server/trpc/routers/businesses.ts) — a real new business is
      // never immediately live, hence this exact copy. `exact: true`
      // matters here: a separate real "Verification pending admin
      // review" line also renders on this page (VerificationStatusBanner)
      // and contains this string as a case-insensitive substring.
      await expect(page.getByText('Pending admin review', { exact: true })).toBeVisible();

      // Real settings-card follow-up on the same page — Business
      // Registration Steps 5-7's "Review & Legal Agreement" section.
      await expect(page.getByText('Review & Legal Agreement')).toBeVisible();
    } finally {
      // Business must be deleted before the account: `businesses.ownerId`
      // is `onDelete: 'set null'`, not cascade, so deleting the user
      // first would orphan the business row instead of removing it.
      await cleanupTestBusinessesByName(businessName);
      await cleanupTestAccountByEmail(email);
    }
  });
});
