import { test, expect } from '@playwright/test';
import { sql, createUser, loginContext, flushRateLimits, uniq, BASE, type TestUser } from './helpers';
import { request as pwRequest } from '@playwright/test';

// The wishlist heart on the business detail page and directory cards: login prompt when signed out,
// toggles when signed in, fixed 44px box (no layout shift), ARIA labels. Screenshots go to audit-results/shots.
let member: TestUser;
let bizId: string;
const NAME = `Wish UI Biz ${uniq('w')}`;
const VIEWPORTS = [{ vp: 'desktop', width: 1440, height: 900 }, { vp: '390', width: 390, height: 844 }];

test.beforeAll(async ({ browser: _b }) => {
  const api = await pwRequest.newContext();
  await flushRateLimits();
  member = await createUser(api, 'wish-ui');
  const [b] = await sql`insert into businesses (name, owner_id, status, category) values (${NAME}, ${member.id}, 'published', 'restaurant') returning id`;
  bizId = b.id;
});

for (const { vp, width, height } of VIEWPORTS) {
  test(`wishlist-ui :: i :: signed-out heart prompts login (${vp}) on detail page and directory card`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width, height } });
    const page = await ctx.newPage();
    await page.goto(`${BASE}/business-directory/${bizId}`, { waitUntil: 'networkidle' });
    const heart = page.getByRole('button', { name: new RegExp(`Sign in to save ${NAME} to wishlist`) }).first();
    await expect(heart).toBeVisible();
    const box = await heart.boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(43);
    expect(box!.height).toBeGreaterThanOrEqual(43);
    await page.screenshot({ path: `audit-results/shots/wishlist-detail-signedout-${vp}.png` });
    await heart.click();
    await page.waitForURL(/\/login\?redirect=/);
    expect(decodeURIComponent(page.url())).toContain(`/business-directory/${bizId}`);

    await page.goto(`${BASE}/business-directory?search=${encodeURIComponent(NAME)}`, { waitUntil: 'networkidle' });
    const cardHeart = page.getByRole('button', { name: new RegExp(`to wishlist`) }).first();
    await cardHeart.scrollIntoViewIfNeeded();
    await expect(cardHeart).toBeVisible();
    await page.screenshot({ path: `audit-results/shots/wishlist-directory-signedout-${vp}.png` });
    await ctx.close();
  });

  test(`wishlist-ui :: d :: signed-in heart toggles with stable size (${vp}), persists, lists on /dashboard/wishlist`, async ({ browser }) => {
    const ctx = await loginContext(browser, member);
    const page = await ctx.newPage();
    await page.setViewportSize({ width, height });
    await sql`delete from wishlists where user_id = ${member.id}`;
    await page.goto(`${BASE}/business-directory/${bizId}`, { waitUntil: 'networkidle' });
    const save = page.getByRole('button', { name: `Save ${NAME} to wishlist` });
    await expect(save).toBeVisible();
    const before = await save.boundingBox();
    await save.click();
    const remove = page.getByRole('button', { name: `Remove ${NAME} from wishlist` });
    await expect(remove).toBeVisible();
    await expect(remove).toHaveAttribute('aria-pressed', 'true');
    const after = await remove.boundingBox();
    expect(Math.round(after!.width)).toBe(Math.round(before!.width));
    expect(Math.round(after!.height)).toBe(Math.round(before!.height));
    expect(Math.round(after!.x)).toBe(Math.round(before!.x));
    expect(Math.round(after!.y)).toBe(Math.round(before!.y));
    await page.screenshot({ path: `audit-results/shots/wishlist-detail-saved-${vp}.png` });
    expect((await sql`select 1 from wishlists where user_id = ${member.id} and business_id = ${bizId}`).length).toBe(1);

    await page.goto(`${BASE}/dashboard/wishlist`, { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: NAME })).toBeVisible();
    await page.screenshot({ path: `audit-results/shots/wishlist-page-${vp}.png` });
    await page.getByRole('button', { name: `Remove ${NAME} from wishlist` }).click();
    await expect(page.getByText('Your wishlist is empty')).toBeVisible();
    expect((await sql`select 1 from wishlists where user_id = ${member.id}`).length).toBe(0);
    await ctx.close();
  });
}
