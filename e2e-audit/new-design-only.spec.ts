import { test, expect } from '@playwright/test';
import { BASE } from './helpers';

// Owner rule, 23 Dec 2026: every visitor gets the new design, also from a search result, an old preview link or an old preview cookie.
const PAGES = ['/', '/about', '/jobs', '/events', '/business-directory', '/community', '/healthcare', '/news', '/classifieds', '/info', '/contact', '/login', '/register', '/adm-group-registration', '/adm-llh-privilege-card', '/search', '/no-such-page'];

for (const [who, cookie, query] of [['first visit', '', ''], ['old design cookie', 'v1', ''], ['old design link', '', '?ui=v1']] as const) {
  test(`new design :: ${who}`, async ({ page, context }) => {
    test.setTimeout(240_000);
    if (cookie) await context.addCookies([{ name: 'ui_preview', value: cookie, url: BASE }]);
    for (const path of PAGES) {
      await page.goto(`${BASE}${path}${query}`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('html'), path).toHaveAttribute('data-ui', 'v2');
      expect(page.url(), path).not.toContain('ui=');
    }
  });
}
