import { test, expect, request as pwRequest } from '@playwright/test';
import { BASE } from './helpers';

// R2: invalid /directory/<id> is a 404 (not 500); the skip link lands on a real target on v1 and v2 pages.
test.describe('r2', () => {
  for (const p of ['/directory/not-a-uuid', '/directory/123', '/directory/not-a-uuid/timeline', '/directory/not-a-uuid/achievements', '/directory/00000000-0000-4000-8000-000000000000']) {
    test(`r2 :: invalid directory id ${p} -> 404`, async () => {
      const r = await (await pwRequest.newContext()).get(BASE + p);
      expect(r.status()).toBe(404);
    });
  }
  const PAGES = ['/', '/about', '/jobs', '/classifieds', '/events', '/news', '/search', '/business-directory', '/directory', '/login', '/contact', '/privacy', '/terms'];
  for (const ui of ['v1', 'v2']) {
    for (const p of PAGES) {
      test(`r2 :: skip link works on ${p} (${ui})`, async ({ browser }) => {
        const ctx = await browser.newContext();
        const page = await ctx.newPage();
        await page.goto(`${BASE}${p}${ui === 'v2' ? '?ui=v2' : ''}`, { waitUntil: 'load' });
        await page.keyboard.press('Tab');
        const link = page.locator('a[href="#main-content"]').first();
        await expect(link).toBeFocused();
        await page.keyboard.press('Enter');
        const info = await page.evaluate(() => {
          const el = document.getElementById('main-content');
          return { exists: !!el, focused: !!el && document.activeElement === el, tag: el?.tagName };
        });
        expect(info.exists, 'skip target exists').toBe(true);
        expect(info.focused, 'skip target focused').toBe(true);
        await ctx.close();
      });
    }
  }
});
