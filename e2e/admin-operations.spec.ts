import { test, expect } from '@playwright/test';

// Admin Operations (BLOCKERS.md #247) — gated behind real credentials
// this session doesn't have yet. A real admin@abudhabimalayalees.com
// account exists in production (id
// vbmZt73IrugN5XJCW3OHjzOSSgEAaVkL — see BLOCKERS.md's own
// admin-verification-gap entries); this session triggered a real
// password reset via Better Auth's own
// POST /api/auth/request-password-reset (not a raw-SQL hack), and the
// user is completing it themselves via the real email link. Set
// E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD once that's done to unskip this
// file — see PROMPTS.md. Selectors below (routes, headings, button
// text) were still taken from the real
// src/components/admin/admin-businesses-manager.tsx and
// admin-reviews-manager.tsx source, not the brief's fictional
// `admin@abudhabimalayalees.com` / `adminpass123` example — this is the
// SAME real account, just missing its password in this session.
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD;

test.describe('Admin operations', () => {
  test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, 'Admin credentials not yet available — see PROMPTS.md / BLOCKERS.md #247.');

  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill(ADMIN_EMAIL ?? '');
    await page.getByLabel('Password').fill(ADMIN_PASSWORD ?? '');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).not.toHaveURL(/\/login/, { timeout: 15000 });
  });

  test('business approval — admin sees the real moderation controls', async ({ page }) => {
    await page.goto('/admin/businesses');
    await expect(page.getByRole('heading', { name: 'Businesses', exact: true })).toBeVisible();

    const search = page.getByPlaceholder('Search name or area...');
    await expect(search).toBeVisible();

    // Real per-row Approve/Reject controls (verifyBusiness mutation) —
    // only asserted present, not exercised against a real business row
    // here, so this spec never leaves an approved/rejected row behind in
    // production data. business-registration.spec.ts already exercises
    // the create half of this workflow end to end with its own
    // guaranteed cleanup.
    await expect(page.getByRole('button', { name: 'Approve' }).first()).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('button', { name: 'Reject' }).first()).toBeVisible();
  });

  test('review moderation — admin sees the real review-moderation UI', async ({ page }) => {
    await page.goto('/admin/reviews');
    await expect(page.getByRole('heading', { name: 'Review Moderation' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Approve selected' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reject selected' })).toBeVisible();
  });
});
