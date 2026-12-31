import { expect, test } from '@playwright/test';
import { createUser, flushRateLimits, hasHorizontalOverflow, loginContext, sql, uniq, unlabeledControls, BASE } from './helpers';

test('an owner adds a cover photo and gallery that show on the public listing', async ({ browser, request }) => {
  await flushRateLimits();
  const owner = await createUser(request, 'bizowner');
  const other = await createUser(request, 'bizother');
  const name = `Photo Cafe ${uniq('p')}`;
  const [{ id }] = await sql`insert into businesses (owner_id, name, category, phone, area, status, verification_status, amenities) values (${owner.id}, ${name}, 'restaurant', '+971501234567', 'Mussafah', 'published', 'verified', ${sql.json(['wifi', 'parking'])}) returning id`;

  const ctx = await loginContext(browser, owner, { width: 390, height: 800 });
  const page = await ctx.newPage();
  await page.goto('/business-settings', { waitUntil: 'networkidle' });
  const png = Buffer.from(await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 2400; c.height = 800; const g = c.getContext('2d')!; g.fillStyle = '#146c43'; g.fillRect(0, 0, 2400, 800); return c.toDataURL('image/png').split(',')[1]; }), 'base64');
  const file = (n: string) => ({ name: n, mimeType: 'image/png', buffer: png });
  await page.getByLabel(`Cover photo for ${name}`).setInputFiles(file('cover.png'));
  await expect(page.getByAltText(`${name} cover photo`)).toBeVisible();
  await page.getByLabel(`Photos for ${name}`).setInputFiles([file('one.png'), file('two.png')]);
  await expect(page.getByText('Photos (2 of 8)')).toBeVisible();
  expect(await hasHorizontalOverflow(page)).toBe(false);

  await page.goto(`/business-directory/${id}`);
  await expect(page.getByAltText(`${name} cover photo`)).toBeVisible();
  await expect(page.getByAltText(`${name} photo 2`)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'What we offer' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^share$/i })).toBeVisible();
  expect(await hasHorizontalOverflow(page)).toBe(false);
  expect(await unlabeledControls(page)).toEqual([]);
  await page.screenshot({ path: '/tmp/biz-public.png', fullPage: true });

  // Another member cannot touch these photos.
  const xctx = await loginContext(browser, other);
  const [{ gallery }] = await sql`select gallery from businesses where id = ${id}`;
  const denied = await xctx.request.post(`${BASE}/api/trpc/businesses.removePhoto`, { headers: { origin: BASE }, data: { json: { businessId: id, url: gallery[0] } } });
  expect(denied.status()).toBe(403);

  await page.goto('/business-settings', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Remove photo 1' }).click();
  await expect(page.getByText('Photos (1 of 8)')).toBeVisible();
  await Promise.all([ctx.close(), xctx.close()]);
});

test('a large picture is shrunk under 1MB before it is stored', async ({ browser, request }) => {
  await flushRateLimits();
  const owner = await createUser(request, 'bizbig');
  const name = `Big Photo ${uniq('p')}`;
  await sql`insert into businesses (owner_id, name, category, status, verification_status) values (${owner.id}, ${name}, 'restaurant', 'published', 'verified')`;
  const ctx = await loginContext(browser, owner);
  const page = await ctx.newPage();
  await page.goto('/business-settings', { waitUntil: 'networkidle' });
  const png = Buffer.from(await page.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 2600; c.height = 1800;
    const g = c.getContext('2d')!; const d = g.createImageData(c.width, c.height);
    for (let i = 0; i < d.data.length; i++) d.data[i] = i % 4 === 3 ? 255 : Math.random() * 256;
    g.putImageData(d, 0, 0);
    return c.toDataURL('image/png').split(',')[1];
  }), 'base64');
  expect(png.length).toBeGreaterThan(5_000_000);
  await page.getByLabel(`Cover photo for ${name}`).setInputFiles({ name: 'huge.png', mimeType: 'image/png', buffer: png });
  const cover = page.getByAltText(`${name} cover photo`);
  await expect(cover).toBeVisible({ timeout: 30_000 });
  const stored = await ctx.request.get(new URL((await cover.getAttribute('src'))!, page.url()).href);
  expect((await stored.body()).length).toBeLessThanOrEqual(1_000_000);
  await ctx.close();
});
