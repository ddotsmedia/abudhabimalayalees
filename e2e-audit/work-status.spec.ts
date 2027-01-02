import { test, expect, request } from '@playwright/test';
import { BASE, createUser, fakeIp, flushRateLimits, hasHorizontalOverflow, loginContext, sql } from './helpers';

test('the work answer decides "Open to work", and a job seeker is not offered "I am hiring"', async ({ browser }) => {
  await flushRateLimits();
  const user = await createUser(await request.newContext({ baseURL: BASE, extraHTTPHeaders: { origin: BASE, 'x-real-ip': fakeIp() } }), 'work');
  const ctx = await loginContext(browser, user, { width: 390, height: 844 });
  const page = await ctx.newPage();
  await page.goto(BASE + '/network/profile', { waitUntil: 'networkidle' });
  await page.getByLabel('Name *').fill('Work Tester');
  await page.getByLabel('Job title *').fill('Accountant');
  await page.getByLabel('Industry *').selectOption({ index: 1 });
  await page.getByLabel('Area in Abu Dhabi *').selectOption({ index: 1 });
  await page.getByLabel('Years of experience *').selectOption({ index: 1 });
  const hiring = page.getByLabel(/I am hiring/);
  await hiring.check();
  await page.getByLabel('Your work now (optional)').selectOption('looking');
  await expect(hiring).toHaveCount(0);
  expect(await hasHorizontalOverflow(page)).toBeFalsy();
  await page.getByRole('button', { name: 'Send for approval' }).click();
  await expect(page.getByText('Sent. Our team will check it.')).toBeVisible({ timeout: 30_000 });
  const [row] = await sql`select work_status, looking_for_work, hiring from network_profiles where display_name = 'Work Tester' order by updated_at desc limit 1`;
  expect(row).toMatchObject({ work_status: 'looking', looking_for_work: true, hiring: false });
  await sql`delete from network_profiles where display_name = 'Work Tester'`;
  await ctx.close();
});
