import { test, expect } from '@playwright/test';
import { TEST_SEARCH_BUSINESS_NAME } from './helpers/constants';

// Search & Filter (BLOCKERS.md #247) — `/business-directory/search`
// hosts the real `AdvancedSearchBrowser` component: a `type="search"`
// input with the real placeholder "Search businesses, products,
// services...", a real "Sort by" select, and category/emirate/amenity
// filter chips — not the task brief's fictional
// `data-testid="business-card"` (grepped the whole business-directory
// component tree before writing this; no such attribute exists anywhere
// in this app). The plainer `/business-directory` page has its own
// simpler `BusinessDirectoryBrowser` — this spec targets the advanced
// search page since "search & filter" is its whole purpose. The business
// searched for here is the synthetic published business
// e2e/global-setup.ts inserts (production currently has zero real
// published businesses — confirmed via a direct psql count before
// writing this suite).
test.describe('Business directory search & filter', () => {
  test('search input finds a real published business by name', async ({ page }) => {
    await page.goto('/business-directory/search');
    await expect(page.getByRole('heading', { name: 'Advanced Search' })).toBeVisible();

    const searchInput = page.getByPlaceholder('Search businesses, products, services...');
    await expect(searchInput).toBeVisible();
    await searchInput.fill(TEST_SEARCH_BUSINESS_NAME);
    await expect(page.getByText(TEST_SEARCH_BUSINESS_NAME)).toBeVisible({ timeout: 10000 });
  });

  test('sort control is real and shows a real default sort', async ({ page }) => {
    await page.goto('/business-directory/search');
    // `sortBy` defaults to 'relevance' (parseSortParam's own fallback).
    // The "Sort: {label}" formatted text (SORT_LABELS) is only used
    // inside the dropdown's own SelectItem list — the trigger's real
    // accessible value is the raw enum ('relevance'), confirmed via a
    // real Playwright accessibility snapshot before writing this
    // assertion (`combobox: relevance`), not the brief's assumption.
    await expect(page.getByRole('combobox').filter({ hasText: 'relevance' })).toBeVisible();
  });

  test('an unmatched query does not show the real business (no broken/stale state)', async ({ page }) => {
    await page.goto('/business-directory/search');
    const searchInput = page.getByPlaceholder('Search businesses, products, services...');
    await searchInput.fill('zzz-no-such-business-zzz-playwright');
    await expect(page.getByText(TEST_SEARCH_BUSINESS_NAME)).not.toBeVisible();
  });
});
