import { test, expect, request } from '@playwright/test';
import { BASE, createUser, flushRateLimits, hasHorizontalOverflow, loginContext, sql, unlabeledControls } from './helpers';
import { trpc } from './trpc';

// Members see each other only after joining: approved by an admin and showing their own profile.
test.beforeEach(flushRateLimits);

test('join, approve, browse, hide, remove', async ({ page, browser }) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 360, height: 800 });
  const api = await request.newContext({ baseURL: BASE });
  const [a, b, boss] = [await createUser(api, 'neta'), await createUser(api, 'netb'), await createUser(api, 'netboss', 'admin')];
  const profile = (name: string) => ({ displayName: name, jobTitle: 'Quantity Surveyor', skills: 'AutoCAD', industry: 'Engineering & Construction', area: 'Mussafah', experience: '4 to 10 years', lookingForWork: true, hiring: false, helpCv: true, helpMentoring: false, helpCareer: false, visible: true });

  await page.goto(BASE + '/network', { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { name: 'Members only, and free' })).toBeVisible();
  expect(await hasHorizontalOverflow(page)).toBe(false);

  const ac = await loginContext(browser, a, { width: 360, height: 800 });
  const me = await ac.newPage();
  await me.goto(BASE + '/network/profile', { waitUntil: 'networkidle' });
  expect(await unlabeledControls(me)).toEqual([]);
  await me.getByLabel('Job title *').fill('Accountant');
  await me.getByLabel('Industry *').selectOption('Finance & Accounting');
  await me.getByLabel('Area in Abu Dhabi *').selectOption('Al Reem Island');
  await me.getByLabel('Years of experience *').selectOption('1 to 3 years');
  await me.getByLabel('Show my profile to other members').check();
  await me.getByRole('button', { name: 'Send for approval' }).click();
  await expect(me.getByRole('status').filter({ hasText: 'Waiting for our check' })).toBeVisible({ timeout: 30_000 });
  expect((await trpc(ac, 'network.save', { ...profile('A'.repeat(3)), skills: 'call 0501234567' })).ok).toBe(false);

  const bc = await loginContext(browser, b);
  const number = `+9715${String(Date.now()).slice(-8)}`;
  const PIXEL = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  expect((await trpc(bc, 'network.save', { ...profile('Net Member B'), whatsapp: number, photo: PIXEL, about: 'Ten years on building sites.', languages: ['Malayalam'], district: 'Thrissur', helpVisa: true })).ok).toBe(true);
  // One number, one profile.
  expect((await trpc(ac, 'network.save', { ...profile(a.name), whatsapp: number })).code).toBe('CONFLICT');
  const other = await bc.newPage();
  await other.goto(BASE + '/network');
  await expect(other.getByTestId('member-card')).toHaveCount(0);

  const adm = await loginContext(browser, boss);
  const admin = await adm.newPage();
  await admin.goto(BASE + '/admin/approvals', { waitUntil: 'networkidle' });
  for (const who of [a.name, 'Net Member B']) {
    const card = admin.getByTestId('approval').filter({ hasText: who });
    await card.getByRole('button', { name: 'Approve' }).click();
    await expect(card).toHaveCount(0);
  }

  await me.goto(BASE + '/network?industry=Engineering%20%26%20Construction', { waitUntil: 'networkidle' });
  await expect(me.getByTestId('member-card').filter({ hasText: 'Net Member B' })).toBeVisible();
  expect(await hasHorizontalOverflow(me)).toBe(false);
  expect(await unlabeledControls(me)).toEqual([]);
  const html = await me.content();
  for (const secret of [b.email, b.id]) expect(html).not.toContain(secret);
  await me.goto(BASE + '/network?district=Thrissur&language=Malayalam&help=helpVisa&status=looking', { waitUntil: 'networkidle' });
  await expect(me.getByTestId('member-card')).toHaveCount(1);

  // Profile page: photo for members only, number only after the request is accepted.
  const [row] = await sql`select id from network_profiles where user_id = ${b.id}`;
  const photo = `/api/network/photo/${row.id}`;
  expect((await ac.request.get(BASE + photo)).status()).toBe(200);
  expect((await api.get(photo)).status()).toBe(404);
  await me.goto(`${BASE}/network/${row.id}`, { waitUntil: 'networkidle' });
  await expect(me.getByText('Ten years on building sites.')).toBeVisible();
  expect(await me.content()).not.toContain(number.slice(1));
  expect(await hasHorizontalOverflow(me)).toBe(false);
  expect(await unlabeledControls(me)).toEqual([]);
  await me.getByRole('button', { name: 'Save: Net Member B' }).click();
  await expect(me.getByRole('button', { name: 'Remove saved profile: Net Member B' })).toBeVisible();
  await me.getByRole('button', { name: 'Connect', exact: true }).click();
  await expect(me.getByText('Request sent', { exact: true })).toBeVisible();
  await me.goto(BASE + '/network/connections', { waitUntil: 'networkidle' });
  expect(await me.content()).not.toContain(number.slice(1));
  await other.goto(BASE + '/network/connections', { waitUntil: 'networkidle' });
  await other.getByRole('button', { name: 'Accept' }).click();
  await expect(other.getByRole('heading', { name: 'Connected' })).toBeVisible();
  await me.goto(BASE + '/network/connections', { waitUntil: 'networkidle' });
  await expect(me.getByRole('link', { name: `WhatsApp ${number}` })).toBeVisible();
  expect(await hasHorizontalOverflow(me)).toBe(false);
  await me.goto(BASE + '/network?saved=1', { waitUntil: 'networkidle' });
  await expect(me.getByTestId('member-card')).toHaveCount(1);

  expect((await trpc(ac, 'network.report', { id: row.id, reason: 'This is a test report.' })).ok).toBe(true);
  await admin.goto(BASE + '/admin/approvals', { waitUntil: 'networkidle' });
  const report = admin.getByTestId('approval').filter({ hasText: 'This is a test report.' });
  await report.getByRole('button', { name: 'Keep the profile' }).click();
  await expect(report).toHaveCount(0);

  // An edit waits for approval, and members keep seeing the approved profile meanwhile.
  const history = 'Surveyor, Sample Company, 2019 - 2023';
  expect((await trpc(bc, 'network.save', { ...profile('Unchecked Name'), whatsapp: number, work: history, photo: PIXEL })).ok).toBe(true);
  await me.goto(BASE + '/network/connections', { waitUntil: 'networkidle' });
  await expect(me.getByTestId('connection').filter({ hasText: 'Net Member B' })).toBeVisible();
  expect(await me.content()).not.toContain('Unchecked Name');
  expect((await ac.request.get(`${BASE}${photo}?pending=1`)).status()).toBe(404);
  await admin.goto(BASE + '/admin/approvals', { waitUntil: 'networkidle' });
  const edit = admin.getByTestId('approval').filter({ hasText: 'Unchecked Name' });
  await expect(edit).toContainText('Changes to an approved profile');
  await edit.getByRole('button', { name: 'Approve' }).click();
  await expect(edit).toHaveCount(0);
  await me.goto(`${BASE}/network/${row.id}`, { waitUntil: 'networkidle' });
  await expect(me.getByRole('heading', { name: 'Unchecked Name' })).toBeVisible();
  await expect(me.getByText(history)).toBeVisible();
  // The account had no member record; the notice still arrived, and the record it made is private.
  const [notice] = await sql`select m.is_publicly_visible, m.show_on_directory from notifications n join members m on m.id = n.member_id where m.user_id = ${b.id} limit 1`;
  expect([notice.is_publicly_visible, notice.show_on_directory]).toEqual([false, false]);

  await me.goto(BASE + '/network?q=nothing-matches-this');
  await expect(me.getByText('No members found yet.')).toBeVisible();

  expect((await trpc(ac, 'network.adminHide', { id: row.id })).code).toBe('FORBIDDEN');
  expect((await trpc(ac, 'network.save', { ...profile(a.name), visible: false })).ok).toBe(true);
  await me.goto(BASE + '/network');
  await expect(me.getByTestId('member-card')).toHaveCount(0);
  // Deleting and removing need the word typed first.
  await me.goto(BASE + '/network/profile', { waitUntil: 'networkidle' });
  await me.getByText('Delete my profile', { exact: true }).click();
  await expect(me.getByRole('button', { name: 'Delete for good' })).toBeDisabled();
  await me.getByLabel('Type DELETE to confirm').fill('delete');
  await expect(me.getByRole('button', { name: 'Delete for good' })).toBeEnabled();
  await admin.goto(`${BASE}/network/${row.id}`, { waitUntil: 'networkidle' });
  await admin.getByText('Admin: remove from network').click();
  await expect(admin.getByRole('button', { name: 'Remove this profile' })).toBeDisabled();
  // Typing before the page has finished loading is not noticed, so type again until the button wakes up.
  await expect(async () => {
    await admin.getByLabel('Type REMOVE to confirm').fill('');
    await admin.getByLabel('Type REMOVE to confirm').fill('REMOVE');
    await expect(admin.getByRole('button', { name: 'Remove this profile' })).toBeEnabled({ timeout: 2000 });
  }).toPass({ timeout: 30_000 });
  await admin.getByRole('button', { name: 'Remove this profile' }).click();
  await expect(admin).toHaveURL(/\/network$/);
  await other.goto(BASE + '/network');
  await expect(other.getByRole('heading', { name: 'Your profile was not approved' })).toBeVisible();
  await sql`delete from network_profiles where user_id in (${a.id}, ${b.id})`;
});
