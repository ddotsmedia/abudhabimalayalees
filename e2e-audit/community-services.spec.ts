import { test, expect, request, type APIRequestContext } from '@playwright/test';
import { BASE, createUser, fakeIp, flushRateLimits, loginContext, sql, uniq } from './helpers';
import { trpc } from './trpc';

test.beforeEach(flushRateLimits);
const phone = () => `050${Math.floor(1_000_000 + Math.random() * 8_999_999)}`;
const visitor = () => request.newContext({ baseURL: BASE, extraHTTPHeaders: { origin: BASE, 'x-real-ip': fakeIp() } });
async function admin(api: APIRequestContext, browser: import('@playwright/test').Browser) {
  const u = await createUser(api, 'svcadmin');
  await sql`update "user" set role = 'admin' where email = ${u.email}`;
  return loginContext(browser, u);
}

test('information pages open with official links', async ({ page }) => {
  for (const [path, text, link] of [
    ['/norka', 'പ്രവാസി ഐഡി കാർഡ്', 'https://id.norkaroots.kerala.gov.in/'],
    ['/associations', 'Kerala Social Center, Abu Dhabi', 'http://www.kscabudhabi.com'],
  ]) {
    await page.goto(BASE + path, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: text })).toBeVisible();
    await expect(page.locator(`a[href="${link}"]`).first()).toBeVisible();
  }
});

test('the digital card shows only valid or not valid to a shop', async ({ browser }) => {
  test.setTimeout(120_000);
  const api = await request.newContext({ baseURL: BASE });
  const ctx = await loginContext(browser, await createUser(api, 'card'));
  const name = uniq('Card Person');
  const mobile = phone();
  const r = await trpc(ctx.request, 'admGroupRegistrations.create', { fullName: name, whatsappNumber: mobile, uaeLocation: 'Musaffah', keralaLocation: 'Kollam', profession: 'Nurse', consent: true }, { ip: fakeIp() });
  expect(r.ok, r.message).toBe(true);
  const page = await ctx.newPage();
  await page.goto(`${BASE}/my-card`, { waitUntil: 'domcontentloaded' });
  await expect(page.getByTestId('digital-card')).toContainText(name, { timeout: 60_000 });
  await expect(page.getByTestId('digital-card')).toContainText(/ADM-\d{5}/);
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download my card' }).click()]);
  expect(file.suggestedFilename()).toMatch(/^ADM-\d{5}-membership-card\.png$/);
  await file.saveAs('/tmp/card-test.png');
  const [row] = await sql`select card_code, member_no from adm_group_registrations where whatsapp_number = ${'+971' + mobile.slice(1)}`;

  const shop = await visitor();
  const html = await (await shop.get(`/card/${row.card_code}`)).text();
  expect(html).toContain('This is an Abudhabi Malayalees membership card.');
  for (const secret of [name, mobile.slice(1), `ADM-${String(row.member_no).padStart(5, '0')}`]) expect(html).not.toContain(secret);
  for (const bad of ['00000000-0000-4000-8000-000000000000', String(row.member_no), 'x']) expect(await (await shop.get(`/card/${bad}`)).text()).toContain('Not valid');
  expect((await shop.get('/my-card', { maxRedirects: 0 })).status()).toBe(307);
  await ctx.close();
});

test('a room is hidden until an admin approves it, and bed space is refused', async ({ browser }) => {
  test.setTimeout(150_000);
  const api = await request.newContext({ baseURL: BASE });
  const ctx = await loginContext(browser, await createUser(api, 'room'));
  const title = uniq('Room in Musaffah');
  const room = { title, category: 'rooms', description: 'One complete room for a family, near the bus stop.', uaeArea: 'Musaffah', contactPhone: '0501112223', price: 1500, consent: true };
  expect((await trpc(ctx.request, 'classifieds.create', room)).ok).toBe(false);
  expect((await trpc(ctx.request, 'classifieds.create', { ...room, roomConfirmed: true, title: 'Bed space available' })).ok).toBe(false);

  const page = await ctx.newPage();
  await page.goto(`${BASE}/classifieds/new?category=rooms`, { waitUntil: 'networkidle' });
  await page.locator('#title').fill(title);
  await page.locator('#price').fill('1500');
  await page.locator('#description').fill(room.description);
  await page.locator('#contactPhone').fill(room.contactPhone);
  await page.getByText('Choose an area').click();
  await page.getByRole('option', { name: 'Musaffah' }).click();
  await page.locator('#classified-consent').click();
  await page.getByRole('button', { name: 'Post listing' }).click();
  await expect(page.getByText('Please confirm the room rules.')).toBeVisible();
  await page.locator('#room-confirm').check();
  await page.getByRole('button', { name: 'Post listing' }).click();
  await expect(page.getByText('An admin will check this before others can see it.')).toBeVisible({ timeout: 60_000 });
  const id = page.url().split('/').pop()!;

  const who = await visitor();
  const listed = async () => (await (await who.get('/rooms')).text()).includes(title);
  const open = async () => (await trpc(who, 'classifieds.getById', { id }, { query: true })).ok;
  expect([await listed(), await open()]).toEqual([false, false]);
  const boss = await admin(api, browser);
  expect((await trpc(boss.request, 'adminDashboard.pending', undefined, { query: true })).data).toMatchObject({ posts: expect.any(Number) });
  expect((await trpc(boss.request, 'classifieds.adminUpdate', { id, needsReview: false })).ok).toBe(true);
  expect([await listed(), await open()]).toEqual([true, true]);
  // Changing it sends it back, also when the category is changed to get around the check.
  expect((await trpc(ctx.request, 'classifieds.update', { id, category: 'other', description: 'A different text for this listing now.' })).ok).toBe(true);
  expect(await listed()).toBe(false);
  expect((await trpc(ctx.request, 'classifieds.update', { id, category: 'rooms' })).ok).toBe(false);
  await sql`delete from classifieds where id = ${id}`;
  await ctx.close();
  await boss.close();
});

test('only an admin adds and reads offers; the website shows the company, never the offer', async ({ browser }) => {
  test.setTimeout(150_000);
  const api = await request.newContext({ baseURL: BASE });
  const who = await visitor();
  const offer = { businessName: uniq('Offer Shop'), offer: '11% off every lunch', area: 'Musaffah', isPublished: true };
  const member = await loginContext(browser, await createUser(api, 'offermem'));
  for (const c of [who, member.request]) expect((await trpc(c, 'offers.adminSave', offer)).ok).toBe(false);
  const boss = await admin(api, browser);
  const page = await boss.newPage();
  await page.goto(`${BASE}/admin/offers`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Add offer' }).click();
  await page.locator('#offer-businessName').fill(offer.businessName);
  await page.locator('#offer-offer').fill(offer.offer);
  await page.locator('#offer-area').fill(offer.area);
  await page.getByRole('button', { name: 'Save offer' }).click();
  await expect(page.locator('#offer-businessName')).toHaveCount(0, { timeout: 30_000 }); // the form closes when it is saved
  await expect(page.getByText(offer.businessName).first()).toBeVisible();
  const shown = async (name: string) => (await (await who.get('/partners')).text()).includes(name);
  expect(await shown(offer.businessName)).toBe(true);
  expect(await shown(offer.offer)).toBe(false);
  // A hidden company is not shown. A company stays a partner when one of its offers ends, until an admin stops it.
  for (const [extra, visible] of [[{ isPublished: false }, false], [{ validUntil: '2020-01-01' }, true]] as const) {
    const name = uniq('Second Shop');
    expect((await trpc(boss.request, 'offers.adminSave', { ...offer, ...extra, businessName: name })).ok).toBe(true);
    expect(await shown(name)).toBe(visible);
  }
  expect((await trpc(boss.request, 'offers.adminSave', { ...offer, website: 'javascript:alert(1)' })).ok).toBe(false);
  await sql`delete from member_offers where offer = ${offer.offer}`;
  await member.close();
  await boss.close();
});
