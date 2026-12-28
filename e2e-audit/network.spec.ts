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
  expect((await trpc(bc, 'network.save', profile('Net Member B'))).ok).toBe(true);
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
  await me.goto(BASE + '/network?q=nothing-matches-this');
  await expect(me.getByText('No members found yet.')).toBeVisible();

  const [row] = await sql`select id from network_profiles where user_id = ${b.id}`;
  expect((await trpc(ac, 'network.adminHide', { id: row.id })).code).toBe('FORBIDDEN');
  expect((await trpc(ac, 'network.save', { ...profile(a.name), visible: false })).ok).toBe(true);
  await me.goto(BASE + '/network');
  await expect(me.getByTestId('member-card')).toHaveCount(0);
  expect((await trpc(adm, 'network.adminHide', { id: row.id })).ok).toBe(true);
  await other.goto(BASE + '/network');
  await expect(other.getByRole('heading', { name: 'Your profile was not approved' })).toBeVisible();
  await sql`delete from network_profiles where user_id in (${a.id}, ${b.id})`;
});
