import { test, expect, request } from '@playwright/test';
import { BASE, createUser, flushRateLimits, hasHorizontalOverflow, loginContext, sql, uniq, uniqMobile, unlabeledControls } from './helpers';
import { trpc } from './trpc';

// A member registers an organisation and posts its events. Nothing is public before an admin approves it.
const NAME = uniq('Kala Sangham');
const PHONE = uniqMobile();
const ABOUT = 'We teach Kerala arts to children and hold a yearly drama festival.';
const good = { name: `${NAME} Two`, kind: 'Arts and culture', area: 'Al Ain', about: ABOUT, contactPerson: 'Some One', phone: uniqMobile(), email: '', website: '', showContact: false, consent: true };
test.beforeEach(flushRateLimits);
test.afterAll(async () => { await sql`delete from events where title like ${NAME + '%'}`; await sql`delete from organisations where name like ${NAME + '%'}`; });

test('register, approve, post an event, change the details, remove', async ({ page, browser }) => {
  test.setTimeout(240_000);
  await page.goto(BASE + '/register-organisation', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('main').getByRole('link', { name: 'Log in' })).toBeVisible();

  const api = await request.newContext({ baseURL: BASE });
  const owner = await createUser(api, 'orgowner');
  const mine = await loginContext(browser, owner, { width: 360, height: 800 });
  const me = await mine.newPage();
  await me.goto(BASE + '/register-organisation', { waitUntil: 'networkidle' });
  expect(await hasHorizontalOverflow(me)).toBe(false);
  expect(await unlabeledControls(me)).toEqual([]);
  await me.getByRole('button', { name: 'Register' }).click();
  await expect(me.locator('#org-name')).toBeFocused();
  for (const [key, v] of [['name', NAME], ['area', 'Musaffah'], ['about', ABOUT], ['contactPerson', 'Private Person'], ['phone', PHONE], ['website', 'kala.example.com']]) await me.locator(`#org-${key}`).fill(v);
  await me.locator('#org-kind').selectOption('Arts and culture');
  await me.locator('#org-consent').check();
  await me.getByRole('button', { name: 'Register' }).click();
  await expect(me.getByText('We are checking your organisation.')).toBeVisible();
  const [row] = await sql`select * from organisations where name = ${NAME}`;
  expect([row.status, row.phone, row.website]).toEqual(['pending', `+971${PHONE.slice(1)}`, 'https://kala.example.com']);
  expect((await page.goto(`${BASE}/associations/${row.slug}`))!.status()).toBe(404);
  const start = new Date(Date.now() + 864e5).toISOString();
  const event = { title: `${NAME} drama night`, description: 'A drama evening for all families.', startDate: start, endDate: start, asOrganisation: true };
  expect((await trpc(mine, 'events.create', event)).code).toBe('FORBIDDEN');

  const boss = await loginContext(browser, await createUser(api, 'orgboss', 'admin'));
  const admin = await boss.newPage();
  await admin.setViewportSize({ width: 390, height: 844 });
  await admin.goto(BASE + '/admin/approvals', { waitUntil: 'networkidle' });
  const waiting = admin.getByTestId('approval').filter({ hasText: NAME });
  await expect(waiting).toContainText('Private Person');
  // The owner changes the text while the admin is reading: the old view cannot approve it.
  expect((await trpc(mine, 'organisations.save', { ...good, name: NAME, area: 'Musaffah', contactPerson: 'Private Person', phone: PHONE, website: 'https://kala.example.com', about: `${ABOUT} New line.` })).ok).toBe(true);
  await waiting.getByRole('button', { name: 'Approve' }).click();
  await expect(waiting).toContainText('New line.');
  expect((await sql`select status from organisations where id = ${row.id}`)[0].status).toBe('pending');
  await waiting.getByRole('button', { name: 'Approve' }).click();
  await expect(waiting).toHaveCount(0);

  await page.goto(BASE + '/associations');
  await page.getByRole('link', { name: `About ${NAME}` }).click();
  await expect(page.getByRole('heading', { level: 1, name: NAME })).toBeVisible();
  const html = await page.content();
  for (const secret of ['Private Person', PHONE.slice(1), owner.email]) expect(html).not.toContain(secret);

  await me.goto(BASE + '/events/new', { waitUntil: 'networkidle' });
  await expect(me.getByLabel(`Post this event in the name of ${NAME}`)).toBeChecked();
  expect((await trpc(mine, 'events.create', event)).ok).toBe(true);
  await me.goto(BASE + '/register-organisation');
  await expect(me.getByRole('listitem').filter({ hasText: 'drama night' })).toContainText('Waiting for our check');
  await admin.reload({ waitUntil: 'networkidle' });
  const post = admin.getByTestId('approval').filter({ hasText: 'drama night' }).filter({ hasText: NAME });
  await expect(post).toContainText(`By ${NAME}`);
  await post.getByRole('button', { name: 'Approve' }).click();
  await expect(post).toHaveCount(0);
  await page.reload();
  await page.getByRole('link', { name: /drama night/ }).click();
  await expect(page.getByRole('main').getByRole('link', { name: NAME })).toBeVisible();
  expect(await page.content()).not.toContain(owner.name);

  // New details wait; the page keeps the old ones, and a refused change stays off it.
  const change = { ...good, name: NAME, area: 'Khalidiyah', contactPerson: 'Private Person', phone: PHONE, showContact: true };
  expect((await trpc(mine, 'organisations.save', change)).ok).toBe(true);
  const org = `${BASE}/associations/${row.slug}`;
  await page.goto(org);
  await expect(page.getByRole('main')).toContainText('Musaffah');
  await admin.reload({ waitUntil: 'networkidle' });
  await expect(waiting).toContainText('Area: Khalidiyah');
  await waiting.getByRole('button', { name: 'Reject' }).click();
  await admin.getByLabel(/^Note to/).fill('Please send a photo of the licence.');
  await admin.getByRole('button', { name: 'Reject this post' }).click();
  await expect(waiting).toHaveCount(0);
  await me.goto(BASE + '/register-organisation');
  await expect(me.getByText('Please send a photo of the licence.')).toBeVisible();
  expect((await trpc(mine, 'organisations.save', change)).ok).toBe(true);
  await admin.reload({ waitUntil: 'networkidle' });
  await waiting.getByRole('button', { name: 'Approve' }).click();
  await expect(waiting).toHaveCount(0);
  await page.goto(org);
  await expect(page.getByRole('main')).toContainText('Khalidiyah');
  await expect(page.locator(`a[href="tel:${row.phone}"]`)).toBeVisible();

  await admin.goto(BASE + '/admin/organisations', { waitUntil: 'networkidle' });
  expect(await hasHorizontalOverflow(admin)).toBe(false);
  const line = admin.getByTestId('organisation-row').filter({ hasText: NAME });
  await line.getByRole('button', { name: 'Remove from website' }).click();
  await line.getByRole('button', { name: 'Remove', exact: true }).click();
  await expect(line).toHaveCount(0);
  expect((await page.goto(org))!.status()).toBe(404);
  await mine.close();
  await boss.close();
});

test('wrong input is refused, a name is used once, and only admins can read the list', async ({ browser }) => {
  const api = await request.newContext({ baseURL: BASE });
  const [a, b] = await Promise.all(['orga', 'orgb'].map(async (n) => loginContext(browser, await createUser(api, n))));
  expect((await trpc(api, 'organisations.save', good)).code).toBe('UNAUTHORIZED');
  for (const bad of [{ phone: '12345' }, { name: '<b>x</b>' }, { website: 'javascript:alert(1)' }, { email: 'nope' }, { consent: false }, { kind: 'Bank' }, { about: 'short' }]) {
    expect((await trpc(a, 'organisations.save', { ...good, ...bad })).ok, JSON.stringify(bad)).toBe(false);
  }
  await flushRateLimits();
  expect((await Promise.all([1, 2].map(() => trpc(a, 'organisations.save', good)))).every((r) => r.ok)).toBe(true);
  expect((await sql`select 1 from organisations where name = ${good.name}`).length).toBe(1);
  expect((await trpc(b, 'organisations.save', { ...good, name: good.name.toUpperCase() })).code).toBe('CONFLICT');
  for (const who of [api, a]) {
    expect(['UNAUTHORIZED', 'FORBIDDEN']).toContain((await trpc(who, 'organisations.adminList', { status: 'pending' }, { query: true })).code);
    expect(['UNAUTHORIZED', 'FORBIDDEN']).toContain((await trpc(who, 'organisations.adminRemove', { id: '00000000-0000-4000-8000-000000000000' })).code);
  }
  await a.close();
  await b.close();
});
