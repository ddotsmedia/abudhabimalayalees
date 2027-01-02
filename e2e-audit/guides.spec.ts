import { test, expect, request } from '@playwright/test';
import { BASE, createUser, hasHorizontalOverflow, loginContext, sql } from './helpers';
import { trpc } from './trpc';

const FIRST = 'emirates-id-renew-or-replace';
test('ready guides wait for an admin, and are public only after publishing', async ({ browser, page }) => {
  test.setTimeout(90_000);
  await sql`delete from info_articles where slug = ${FIRST}`;
  const api = await request.newContext({ baseURL: BASE });
  expect((await trpc(api, 'info.adminAddStarter', undefined)).code).toBe('UNAUTHORIZED');
  const boss = await loginContext(browser, await createUser(api, 'guideboss', 'admin'), { width: 390, height: 844 });
  const admin = await boss.newPage();
  await admin.goto(BASE + '/admin/info', { waitUntil: 'networkidle' });
  await admin.getByRole('button', { name: /ready guides? for checking/ }).click();
  await expect(admin.getByRole('button', { name: /for checking/ })).toHaveCount(0);
  await expect(admin.getByText('Emirates ID: renew it, or replace a lost card').first()).toBeVisible();
  const address = `${BASE}/info/residency/${FIRST}`;
  expect((await page.goto(address))!.status()).toBe(404);
  const [row] = await sql`select id, status from info_articles where slug = ${FIRST}`;
  expect(row.status).toBe('pending_review');
  expect((await trpc(boss, 'info.adminPublish', { id: row.id })).ok).toBe(true);
  expect((await page.goto(address))!.status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'Lost, stolen or damaged' })).toBeVisible();
  // Pressing it again never adds a second copy.
  expect((await trpc(boss, 'info.adminAddStarter', undefined)).data).toEqual({ added: 0 });
  await sql`update info_articles set status = 'pending_review' where slug = ${FIRST}`;
  await boss.close();
});

test('the travel page fits a phone and remembers the checklist', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(BASE + '/travel', { waitUntil: 'networkidle' });
  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.getByLabel('Emirates ID').check();
  await expect(page.getByText('1 of 11 ready.')).toBeVisible();
  await page.reload({ waitUntil: 'networkidle' });
  await expect(page.getByLabel('Emirates ID')).toBeChecked();
});
