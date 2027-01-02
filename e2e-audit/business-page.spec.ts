import { test, expect, request } from '@playwright/test';
import { BASE, createUser, loginContext, sql, uniq, hasHorizontalOverflow, unlabeledControls } from './helpers';

// Quick filters, cards with a cover and share button, "post your need" through approval, and the owner's QR poster.
test('business page: filters, need after approval, QR poster for the owner', async ({ page, browser }) => {
  test.setTimeout(240_000);
  const api = await request.newContext({ baseURL: BASE });
  const [owner, boss] = [await createUser(api, 'shopowner'), await createUser(api, 'shopboss', 'admin')];
  const name = uniq('Poster Shop');
  const week = JSON.stringify(Object.fromEntries(['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].map((d) => [d, [{ open: '00:00', close: '23:59' }]])));
  const [shop] = await sql`insert into businesses (owner_id, name, status, whatsapp, structured_hours) values (${owner.id}, ${name}, 'published', '+971500000001', ${week}::jsonb) returning id`;
  try {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(`${BASE}/business-directory?open=1&wa=1&search=${encodeURIComponent(name)}`, { waitUntil: 'networkidle' });
    await expect(page.getByText('● Open now')).toBeVisible();
    await expect(page.getByRole('button', { name: `Share ${name}` })).toBeVisible();
    expect(await hasHorizontalOverflow(page)).toBe(false);
    expect(await unlabeledControls(page)).toEqual([]);

    const title = uniq('Need a plumber in Musaffah');
    const o = await loginContext(browser, owner, { width: 360, height: 800 });
    const me = await o.newPage();
    await me.goto(`${BASE}/notices/new?type=service`, { waitUntil: 'networkidle' });
    await expect(me.locator('#notice-kind')).toHaveValue('service');
    await me.locator('#notice-title').fill(title);
    await me.locator('#notice-details').fill('Kitchen sink is leaking, this week please.');
    await me.getByRole('button', { name: 'Send my notice' }).click();
    await expect(me.getByTestId('my-notice').filter({ hasText: title })).toContainText('Waiting for our check');
    await page.goto(`${BASE}/business-directory`, { waitUntil: 'networkidle' });
    await expect(page.getByText(title)).toHaveCount(0);
    await sql`update community_notices set status = 'approved' where title = ${title}`;
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.getByText(title)).toBeVisible();
    await sql`delete from community_notices where title = ${title}`;

    // The poster button is for the owner and admins only.
    await page.goto(`${BASE}/business-directory/${shop.id}`, { waitUntil: 'networkidle' });
    await expect(page.getByRole('link', { name: 'QR poster' })).toHaveCount(0);
    await me.goto(`${BASE}/business-directory/${shop.id}`, { waitUntil: 'networkidle' });
    await me.getByRole('link', { name: 'QR poster' }).click();
    await expect(me.locator('#qr-poster canvas')).toBeVisible();
    await expect(me.getByRole('button', { name: 'Print poster' })).toBeVisible();
    await o.close();
    const b = await loginContext(browser, boss);
    const admin = await b.newPage();
    await admin.goto(`${BASE}/business-directory/${shop.id}`, { waitUntil: 'networkidle' });
    await expect(admin.getByRole('link', { name: 'QR poster' })).toBeVisible();
    await b.close();
  } finally {
    await sql`delete from businesses where id = ${shop.id}`;
  }
});
