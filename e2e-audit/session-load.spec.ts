import { test, expect, request as pwRequest } from '@playwright/test';
import { createUser, loginContext, flushRateLimits, BASE, type TestUser } from './helpers';

// R3: /api/auth/get-session must never rate-limit normal browsing. One user, one IP, 60 page views in 60s.
let member: TestUser;
test.beforeAll(async () => {
  await flushRateLimits();
  member = await createUser(await pwRequest.newContext(), 'sessload');
});

const PAGES = ['/', '/business-directory', '/jobs', '/classifieds', '/events', '/news', '/directory', '/about'];

test.describe('session-load', () => {
  test('session-load :: a :: 60 page views in 60s as one signed-in user -> 0 x 429, <=2 get-session calls per page', async ({ browser }) => {
    test.setTimeout(180_000);
    const ctx = await loginContext(browser, member);
    const page = await ctx.newPage();
    let n429 = 0;
    let perPage = 0;
    const counts: number[] = [];
    page.on('response', (r) => {
      if (r.url().includes('/api/auth/get-session')) { perPage++; if (r.status() === 429) n429++; }
    });
    const start = Date.now();
    for (let i = 0; i < 60; i++) {
      perPage = 0;
      const t0 = Date.now();
      await page.goto(`${BASE}${PAGES[i % PAGES.length]}`, { waitUntil: 'load' });
      await page.waitForTimeout(300);
      counts.push(perPage);
      const wait = 1000 * (i + 1) - (Date.now() - start);
      if (wait > 0) await page.waitForTimeout(wait);
      expect(Date.now() - t0, 'page load must not hang').toBeLessThan(15_000);
    }
    expect(n429, 'get-session 429 count').toBe(0);
    expect(Math.max(...counts), 'max get-session calls on one page').toBeLessThanOrEqual(2);
    await ctx.close();
  });

  test('session-load :: b :: burst of 150 get-session calls from one IP -> 0 x 429', async ({ browser }) => {
    const ctx = await loginContext(browser, member);
    const out = await Promise.all(Array.from({ length: 150 }, () => ctx.request.get(`${BASE}/api/auth/get-session`).then((r) => r.status())));
    expect(out.filter((s) => s === 429).length).toBe(0);
    await ctx.close();
  });

  test('session-load :: c :: a stalled get-session never blocks the page (UI renders logged-out within 10s)', async ({ browser }) => {
    const ctx = await loginContext(browser, member);
    const page = await ctx.newPage();
    await page.route('**/api/auth/get-session', () => { /* never respond */ });
    const t0 = Date.now();
    await page.goto(`${BASE}/business-directory`, { waitUntil: 'load', timeout: 15_000 });
    await expect(page.locator('main, h1').first()).toBeVisible({ timeout: 10_000 });
    expect(Date.now() - t0).toBeLessThan(15_000);
    await ctx.close();
  });
});
