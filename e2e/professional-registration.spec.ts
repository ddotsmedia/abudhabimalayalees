import { test, expect } from '@playwright/test';
import { cleanupTestAccountByEmail } from './helpers/db';
import { uniqueTestEmail } from './helpers/constants';

// Professional Registration (BLOCKERS.md #247) — `/register` is a real,
// already-shipped 6-step wizard (RegisterForm +
// src/components/auth/steps/role-selection-step.tsx through
// preferences-confirmation-step.tsx, built in the earlier "Advanced
// Professional Registration Form" phase), NOT the task brief's fictional
// single-page form with `input[name="fullName"]`-style selectors. Every
// selector below was copied from those real component files after
// reading them end to end, not invented from the brief. `/verify-email`
// and `/verify-phone` still exist as separate, skippable post-signup
// routes (unrelated to this wizard) and aren't part of this flow.
test.describe('Professional registration', () => {
  test('Step 1 shows the real role cards and account fields (no signup)', async ({ page }) => {
    await page.goto('/register');
    await expect(page.getByRole('heading', { name: 'Join the community' })).toBeVisible();
    await expect(page.getByText('Step 1 of 6')).toBeVisible();

    for (const role of ['Job Seeker', 'Freelancer', 'Business Owner', 'Educator', 'Recruiter']) {
      await expect(page.getByRole('button', { name: role, exact: true })).toBeVisible();
    }

    await expect(page.getByLabel('Full name')).toBeVisible();
    await expect(page.getByLabel('Email')).toBeVisible();
    await expect(page.getByLabel('Password')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible();
    // "Sign in" here is a real <button onClick={() => router.push('/login')}>,
    // not an <a>/<Link> — confirmed by reading role-selection-step.tsx.
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
  });

  test('completes the real 6-step wizard end to end and reaches the welcome screen', async ({ page }) => {
    // Six real steps with several real tRPC round trips (account
    // creation, profile updates, skill add, timeline query) — genuinely
    // slower than a typical test, and this also consumes one of this
    // app's real 3-signups-per-hour-per-IP slots (src/lib/auth.ts's
    // checkConfigurableRateLimit('register', ...)) — see
    // playwright.config.ts's own comment on why retries are off.
    test.slow();
    const email = uniqueTestEmail('professional');

    try {
      await page.goto('/register');

      // Step 1 — Account Type & Role Selection (folds in the original
      // account-credential fields — see role-selection-step.tsx's own
      // comment on why).
      await page.getByRole('button', { name: 'Job Seeker', exact: true }).click();
      await page.getByLabel('Full name').fill('Playwright Test Professional');
      await page.getByLabel('Email').fill(email);
      await page.getByLabel('Password').fill('PlaywrightTest123!');
      await page.getByRole('button', { name: 'Continue' }).click();

      // Step 2 — Profile Import (resume/LinkedIn/skip).
      await expect(page.getByText('Step 2 of 6')).toBeVisible({ timeout: 15000 });
      await page.getByRole('button', { name: 'Skip import, fill manually' }).click();

      // Step 3 — Personal details.
      await expect(page.getByText('Step 3 of 6')).toBeVisible();
      await page.getByLabel('Professional headline').fill('QA Automation Engineer');
      await page.getByLabel('Bio / About').fill('Playwright E2E test account — created and deleted automatically by the automated test suite, not a real member.');
      await page.getByRole('button', { name: 'Continue' }).click();

      // Step 4 — Skills & expertise (real skills.ts / memberSkills
      // infrastructure, not a second parallel data model).
      await expect(page.getByText('Step 4 of 6')).toBeVisible();
      const skillInput = page.getByLabel('Add a skill');
      await skillInput.fill('Playwright Testing');
      await skillInput.press('Enter');
      await expect(page.getByText('Playwright Testing', { exact: true })).toBeVisible({ timeout: 10000 });
      await page.getByRole('button', { name: 'Continue' }).click();

      // Step 5 — Experience & education (career_timeline; nothing
      // required to continue).
      await expect(page.getByText('Step 5 of 6')).toBeVisible();
      await page.getByRole('button', { name: 'Continue' }).click();

      // Step 6 — Preferences & confirmation. Both agreement checkboxes
      // are mandatory (canSubmit gate in preferences-confirmation-step.tsx).
      await expect(page.getByText('Step 6 of 6')).toBeVisible();
      await page.getByRole('checkbox', { name: /Privacy Policy/ }).click();
      await page.getByRole('checkbox', { name: /Terms of Service/ }).click();
      await page.getByRole('button', { name: 'Complete Registration' }).click();

      await expect(page.getByRole('heading', { name: 'Welcome to Abu Dhabi Malayalees!' })).toBeVisible({ timeout: 15000 });
      await expect(page.getByText(/Profile completion: \d+%/)).toBeVisible();
    } finally {
      await cleanupTestAccountByEmail(email);
    }
  });
});
