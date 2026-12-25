import { test, expect, request } from '@playwright/test';
import { BASE, createUser, flushRateLimits, hasHorizontalOverflow, loginContext, sql, uniq, unlabeledControls } from './helpers';
import { trpc } from './trpc';

// A notice is public only after an admin approves it, and never with a name. The notice bar is the admin's.
const TITLE = `${uniq('Lost a black bag')} near the bus station`;
const BAR = uniq('Onam programme moved');
test.beforeEach(flushRateLimits);
test.afterAll(async () => {
  await sql`delete from community_notices where title = ${TITLE}`;
  await sql`delete from site_settings where key = 'site_config:notice_bar'`;
});

test('send, approve, show, take off; admin notice bar on and off', async ({ page, browser }) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(BASE + '/notices', { waitUntil: 'networkidle' });
  expect(await hasHorizontalOverflow(page)).toBe(false);
  expect(await unlabeledControls(page)).toEqual([]);

  const api = await request.newContext({ baseURL: BASE });
  const [sender, boss] = [await createUser(api, 'sender'), await createUser(api, 'noticeboss', 'admin')];
  const s = await loginContext(browser, sender, { width: 360, height: 800 });
  const me = await s.newPage();
  await me.goto(BASE + '/notices/new', { waitUntil: 'networkidle' });
  expect(await unlabeledControls(me)).toEqual([]);
  await me.getByRole('button', { name: 'Send my notice' }).click();
  await expect(me.getByRole('alert').filter({ hasText: 'type of notice' })).toBeVisible();
  await me.locator('#notice-kind').selectOption('lost');
  await me.locator('#notice-title').fill(TITLE);
  await me.locator('#notice-details').fill('<b>It was</b> left on the bench on Friday evening.');
  await me.getByRole('button', { name: 'Send my notice' }).click();
  await expect(me.getByTestId('my-notice').filter({ hasText: TITLE })).toContainText('Waiting for our check', { timeout: 30_000 });
  const [row] = await sql`select * from community_notices where title = ${TITLE}`;
  expect([row.status, row.details]).toEqual(['pending', 'It was left on the bench on Friday evening.']);
  await page.reload();
  await expect(page.getByTestId('notice').filter({ hasText: TITLE })).toHaveCount(0);

  const b = await loginContext(browser, boss);
  const admin = await b.newPage();
  await admin.goto(BASE + '/admin/approvals', { waitUntil: 'networkidle' });
  const card = admin.getByTestId('approval').filter({ hasText: TITLE });
  await card.getByRole('button', { name: 'Approve' }).click();
  await expect(card).toHaveCount(0);
  await page.goto(BASE + '/notices?type=lost');
  await expect(page.getByTestId('notice').filter({ hasText: TITLE })).toBeVisible();
  const html = await page.content();
  for (const secret of [sender.email, sender.id]) expect(html).not.toContain(secret);
  expect((await trpc(s, 'notices.adminHide', { id: row.id })).code).toBe('FORBIDDEN');
  expect((await trpc(s, 'notices.setBar', { on: true, text: 'x', link: '' })).code).toBe('FORBIDDEN');
  expect((await trpc(b, 'notices.setBar', { on: true, text: 'x', link: 'javascript:alert(1)' })).ok).toBe(false);

  await expect(page.getByTestId('notice-bar')).toHaveCount(0);
  await admin.goto(BASE + '/admin/notice-bar', { waitUntil: 'networkidle' });
  await admin.locator('#bar-text').fill(BAR);
  await admin.locator('#bar-link').fill('/notices');
  await admin.getByRole('button', { name: 'Show on website' }).click();
  await expect(admin.getByText('The bar is showing on every page.')).toBeVisible();
  for (const path of ['/', '/adm-group-registration', '/notices']) {
    await page.goto(BASE + path);
    await expect(page.getByTestId('notice-bar').getByRole('link', { name: BAR })).toHaveAttribute('href', '/notices');
    expect(await hasHorizontalOverflow(page)).toBe(false);
  }
  await page.screenshot({ path: '/tmp/notices.png' });
  await admin.getByRole('button', { name: 'Turn off' }).click();
  await expect(admin.getByText('The bar is off.')).toBeVisible();
  await page.goto(BASE + '/');
  await expect(page.getByTestId('notice-bar')).toHaveCount(0);

  await admin.goto(BASE + '/notices', { waitUntil: 'networkidle' });
  await admin.getByTestId('notice').filter({ hasText: TITLE }).getByRole('button', { name: 'Take off the website' }).click();
  await admin.getByRole('button', { name: 'Yes, take off the website' }).click();
  await expect.poll(async () => (await sql`select status from community_notices where id = ${row.id}`)[0].status).toBe('rejected');
});
