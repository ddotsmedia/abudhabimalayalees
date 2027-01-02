import { expect, test } from '@playwright/test';
import { createUser, flushRateLimits, hasHorizontalOverflow, loginContext, sql, uniq } from './helpers';

test('a new business is previewed in full before it can be approved', async ({ browser, request }) => {
  await flushRateLimits();
  const admin = await createUser(request, 'bizprev', 'admin');
  const name = `Preview Typing ${uniq('p')}`;
  await sql`insert into businesses (name, category, description, phone, email, area, status, verification_status) values (${name}, 'typing', 'Visa and Emirates ID typing.', '+971501234567', 'preview@example.com', 'Mussafah', 'draft', 'pending')`;

  const ctx = await loginContext(browser, admin);
  const page = await ctx.newPage();
  await page.goto('/admin/businesses');
  await page.getByLabel('Search businesses').fill(name);
  const row = page.getByRole('row').filter({ hasText: name });
  // No way to make it public straight from the list.
  await expect(row.getByRole('button', { name: /^(approve|publish)/i })).toHaveCount(0);
  await row.getByRole('button', { name: 'Preview & approve' }).click();

  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('Visa and Emirates ID typing.')).toBeVisible();
  await expect(dialog.getByText('+971501234567')).toBeVisible();
  await expect(dialog.getByText('Mussafah', { exact: true })).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Reject' })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 800 });
  await expect(dialog.getByRole('button', { name: 'Approve and publish' })).toBeInViewport();
  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.screenshot({ path: '/tmp/biz-preview.png' });

  await dialog.getByRole('button', { name: 'Approve and publish' }).click();
  await expect.poll(async () => (await sql`select status || ' ' || verification_status as s from businesses where name = ${name}`)[0].s).toBe('published verified');
  await ctx.close();
});
