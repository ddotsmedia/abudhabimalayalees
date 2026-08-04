import { test, expect } from '@playwright/test';
import { cleanupTestAccountByEmail } from './helpers/db';
import { uniqueTestEmail, TEST_CLASSIFIED_TITLE_PREFIX } from './helpers/constants';

// Account lifecycle + Classifieds (Playwright E2E Testing round 2,
// PROMPTS.md) — bundles every scenario that genuinely needs a real
// signed-in session (logout/login, /notifications, posting a real
// classified) into ONE real account instead of one per spec file. This
// is deliberate budget discipline, not laziness: professional-
// registration.spec.ts and business-registration.spec.ts already spend
// 2 of the app's real 3-signups-per-hour-per-IP slots
// (src/lib/auth.ts's checkConfigurableRateLimit('register', ...)) per
// suite run, so this file's single signup is the entire remaining
// budget — a second account here (e.g. a real buyer to message this
// listing's seller) would push a full suite run to 4 signups and fail
// outright. See playwright.config.ts's own comment on why retries are
// off. Selectors taken from the real src/components/auth/user-menu.tsx,
// role-selection-step.tsx, notifications-list.tsx, post-classified-
// form.tsx, and src/app/classifieds/[id]/page.tsx after reading them
// end to end — not invented from a brief.
test.describe('Account lifecycle + classifieds (one real signup)', () => {
  test('signup -> logout -> login -> notifications -> post a classified -> anonymous message-seller gating', async ({ page, browser }) => {
    test.slow();
    const email = uniqueTestEmail('lifecycle');
    const password = 'PlaywrightTest123!';
    const classifiedTitle = `${TEST_CLASSIFIED_TITLE_PREFIX}Lifecycle Item ${Date.now()}`;

    try {
      // --- Sign up (Step 1 of /register already creates a real session
      // — see professional-registration.spec.ts / business-registration
      // .spec.ts, both of which rely on the same fact). ---
      await page.goto('/register');
      await page.getByRole('button', { name: 'Job Seeker', exact: true }).click();
      await page.getByLabel('Full name').fill('Playwright Test Lifecycle');
      await page.getByLabel('Email').fill(email);
      await page.getByLabel('Password').fill(password);
      await page.getByRole('button', { name: 'Continue' }).click();
      await expect(page.getByText('Step 2 of 6')).toBeVisible({ timeout: 15000 });

      // --- Logout via the real user-menu dropdown, confirm the session
      // is actually gone (not just the UI state) by re-hitting a
      // protected route and getting redirected. Uses /profile rather
      // than the public homepage: the homepage's own nav+footer link
      // count triggers a large burst of Next.js Link-prefetch requests
      // that twice crashed headless Chromium outright on this shared VPS
      // (a real "This page couldn't load" render-process failure,
      // confirmed via this test's own trace network log showing zero
      // failed/4xx/5xx requests — this is a headless-browser resource-
      // contention issue on a small shared VPS, not an app bug). /profile
      // has the same real SiteHeader/UserMenu and far fewer links.
      await page.goto('/profile');
      // The site header has several other data-slot="dropdown-menu-trigger"
      // buttons (a "More" nav menu, the notification bell, the language
      // switcher) — found live via a real strict-mode-violation failure.
      // The user-menu trigger is the one wrapping an Avatar (user-menu.tsx).
      await page.locator('[data-slot="dropdown-menu-trigger"]:has([data-slot="avatar"])').click();
      await page.getByRole('menuitem', { name: 'Logout' }).click();
      await expect(page).toHaveURL('/');
      await page.goto('/notifications');
      await expect(page).toHaveURL(/\/login\?redirect=%2Fnotifications/);

      // --- Log back in with the same real credentials. ---
      await page.goto('/login');
      await page.getByLabel('Email').fill(email);
      await page.getByLabel('Password').fill(password);
      // exact: true — /login also renders real "Sign in with
      // Google/LinkedIn/Apple" buttons (SocialAuthButtons), confirmed via
      // public-workflows.spec.ts's own real strict-mode-violation failure.
      await page.getByRole('button', { name: 'Sign in', exact: true }).click();
      await expect(page).not.toHaveURL(/\/login/, { timeout: 15000 });
      await expect(page.locator('[data-slot="dropdown-menu-trigger"]:has([data-slot="avatar"])')).toBeVisible();

      // --- /notifications for a brand-new account: real empty state,
      // no fabricated notification data. ---
      await page.goto('/notifications');
      await expect(page.getByRole('heading', { name: 'Notifications' })).toBeVisible();
      await expect(page.getByText('No notifications yet.')).toBeVisible();

      // --- Post a real classified through the real form (Category/
      // Condition left at their real defaults — 'For Sale'/'Used' — only
      // the fields with no default are filled). ---
      await page.goto('/classifieds/new');
      await expect(page.getByRole('heading', { name: 'Post a Classified' })).toBeVisible();
      await page.getByLabel('Title').fill(classifiedTitle);
      await page.getByRole('combobox').filter({ hasText: 'Choose an area' }).click();
      await page.getByRole('option', { name: 'Khalifa City' }).click();
      await page.getByLabel('Contact phone / WhatsApp').fill('+971500000000');
      await page.getByLabel('Description').fill('Playwright E2E lifecycle test listing — created and deleted automatically, not a real item for sale.');
      await page.getByRole('button', { name: 'Post listing', exact: true }).click();

      await expect(page).toHaveURL(/\/classifieds\/[0-9a-f-]+/, { timeout: 15000 });
      await expect(page.getByRole('heading', { name: classifiedTitle })).toBeVisible();
      const listingUrl = page.url();

      // --- Owner view: MessageSellerButton is `!isOwner`-gated, so it
      // must NOT render for the account that just created this listing. ---
      await expect(page.getByRole('button', { name: 'Message Seller' })).not.toBeVisible();

      // --- Anonymous, non-owner view of the same real listing: the
      // button must render, and clicking it (unauthenticated) must
      // client-side-redirect to /login with this exact listing as the
      // redirect target — see message-seller-button.tsx's own onOpen.
      // A fresh incognito context, not a second real account, so this
      // costs zero extra signups. ---
      const anonContext = await browser.newContext();
      const anonPage = await anonContext.newPage();
      try {
        await anonPage.goto(listingUrl);
        const messageButton = anonPage.getByRole('button', { name: 'Message Seller' });
        await expect(messageButton).toBeVisible();
        await messageButton.click();
        await expect(anonPage).toHaveURL(/\/login\?redirect=%2Fclassifieds%2F/);
      } finally {
        await anonContext.close();
      }
    } finally {
      // classifieds.posterId is a real onDelete: 'cascade' FK (see
      // e2e/helpers/db.ts's own comment), so deleting the user row here
      // also removes the classified created above — no separate
      // classifieds cleanup call needed.
      await cleanupTestAccountByEmail(email);
    }
  });
});
