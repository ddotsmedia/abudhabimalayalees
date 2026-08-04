import { test, expect } from '@playwright/test';

// Public / unauthenticated workflows (Playwright E2E Testing round 2,
// PROMPTS.md) — every assertion here is reachable with zero real
// signups, deliberately, so this file adds real coverage without
// touching the app's real 3-signups-per-hour-per-IP limiter
// (src/lib/auth.ts's checkConfigurableRateLimit('register', ...)) that
// professional-registration.spec.ts/business-registration.spec.ts
// already budget 2 of 3 slots against per suite run — see
// playwright.config.ts's own comment on why retries are off. Selectors
// below were taken from the real source (src/components/auth/
// login-form.tsx, forgot-password-form.tsx, src/components/classifieds/
// classifieds-browser.tsx, src/components/events/events-browser.tsx,
// src/lib/i18n/locales/en.json's `directory` keys, middleware.ts's
// PROTECTED_PREFIXES), not invented from a brief.
//
// KNOWN FLAKE, disclosed not fixed (re-confirms PROMPTS.md #247's own
// finding, from a new angle): Nginx's `limit_req zone=login rate=5r/m`
// on `/api/auth/*` is tighter than intuition suggests, because
// SiteHeader's UserMenu calls `/api/auth/get-session` on every single
// page navigation, not just on real sign-in attempts. Running this
// whole file back-to-back reliably burns that budget by the last test
// (confirmed live: the exact same 'forgot-password flow' test passes
// cleanly in isolation — `-g 'forgot-password flow'` — but 503s when run
// after this file's 7 earlier page loads). This is real, already-
// disclosed shared-VPS-infra behavior this session did NOT touch (per
// the standing "no session touches Nginx" rule in CLAUDE.md) — a 503
// here means "the suite ran too much /api/auth traffic too fast," not
// "the forgot-password feature is broken" (see this same test passing
// standalone). Not worth a sleep()-based workaround: this file's own
// no-retries-anywhere-in-this-suite convention (see playwright.config.ts)
// already treats a rate-limit-shaped failure as a real, visible signal
// rather than something to paper over.
test.describe('Login / forgot-password (public)', () => {
  test('login page shows the real form', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    await expect(page.getByLabel('Email')).toBeVisible();
    await expect(page.getByLabel('Password')).toBeVisible();
    // exact: true — SocialAuthButtons on this same card renders "Sign in
    // with Google/LinkedIn/Apple" buttons too (all real, not fixtures),
    // found the hard way via a real strict-mode-violation test failure.
    await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Forgot password?' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Register' })).toBeVisible();
  });

  test('wrong credentials show a real inline error, not a crash', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill('playwright-test-no-such-account@example.com');
    await page.getByLabel('Password').fill('DefinitelyWrongPassword123!');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    // login-form.tsx renders authClient's real error in a role="alert" —
    // asserting the role rather than a hardcoded message, since the
    // exact wording is Better Auth's own and not this app's copy.
    await expect(page.getByRole('alert')).toBeVisible({ timeout: 15000 });
    await expect(page).toHaveURL(/\/login/);
  });

  test('forgot-password flow reaches the real confirmation screen', async ({ page }) => {
    await page.goto('/forgot-password');
    await expect(page.getByRole('heading', { name: 'Reset your password' })).toBeVisible();
    // No account needs to exist for this — requestPasswordReset
    // deliberately doesn't leak whether the address is registered (see
    // the real "If an account exists..." copy asserted below), so this
    // creates no data and needs no cleanup.
    await page.getByLabel('Email').fill('playwright-test-forgot-password@example.com');
    await page.getByRole('button', { name: 'Send reset link' }).click();
    await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('If an account exists for that address, a reset link is on its way.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Back to sign in' })).toBeVisible();
  });
});

test.describe('Route gating (public)', () => {
  test('protected routes redirect an anonymous visitor to login', async ({ page }) => {
    await page.goto('/classifieds/new');
    await expect(page).toHaveURL(/\/login\?redirect=%2Fclassifieds%2Fnew/);

    await page.goto('/notifications');
    await expect(page).toHaveURL(/\/login\?redirect=%2Fnotifications/);
  });
});

test.describe('Classifieds browse (public)', () => {
  test('classifieds board renders the real search/filter UI', async ({ page }) => {
    await page.goto('/classifieds');
    await expect(page.getByRole('heading', { name: 'Classifieds', exact: true })).toBeVisible();
    await expect(page.getByPlaceholder('Search listings...')).toBeVisible();
  });
});

test.describe('Events browse (public, read-only)', () => {
  test('events board switches between real Upcoming/Past tabs', async ({ page }) => {
    await page.goto('/events');
    await expect(page.getByRole('heading', { name: 'Events', exact: true })).toBeVisible();

    const upcoming = page.getByRole('button', { name: 'Upcoming' });
    const past = page.getByRole('button', { name: 'Past events' });
    await expect(upcoming).toBeVisible();
    await expect(past).toBeVisible();

    // Events is entirely read-only (no RSVP/interest action exists in
    // events-browser.tsx's real JSX) — this suite only exercises the
    // real tab-switch and its real empty states, not a fabricated RSVP
    // flow. Production has zero real events either way (confirmed via a
    // direct psql count before writing this — same near-empty-data
    // pattern as jobs/businesses/members/classifieds per MEMORY.md's
    // native-Postgres-cluster-migration note), so both real empty
    // states are asserted directly rather than hedged.
    await expect(page.getByText('No upcoming events scheduled yet.')).toBeVisible();
    await past.click();
    await expect(page.getByText('No past events on record.')).toBeVisible();
  });
});

test.describe('Members directory browse (public)', () => {
  test('directory renders the real search UI', async ({ page }) => {
    await page.goto('/directory');
    await expect(page.getByRole('heading', { name: 'Members Directory' })).toBeVisible();
    await expect(page.getByPlaceholder('Search by name or profession...')).toBeVisible();
  });

  test('a nonexistent member id real-404s', async ({ page }) => {
    const response = await page.goto('/directory/00000000-0000-0000-0000-000000000000');
    expect(response?.status()).toBe(404);
  });
});
