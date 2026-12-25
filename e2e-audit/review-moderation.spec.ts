import { test, expect, request } from '@playwright/test';
import { BASE, createUser, flushRateLimits, loginContext, sql, uniq } from './helpers';
import { trpc } from './trpc';

// A review is public only after an admin approves it, the owner hears of it only then, and an admin can delete it.
const NAME = uniq('Review Test Shop');
const TEXT = uniq('Friendly staff and quick service here');
test.beforeEach(flushRateLimits);
test.afterAll(async () => { await sql`delete from businesses where name = ${NAME}`; });

test('held, approved, shown, deleted', async ({ page, browser }) => {
  test.setTimeout(300_000);
  const api = await request.newContext({ baseURL: BASE });
  const [owner, writer, boss] = [await createUser(api, 'shopowner'), await createUser(api, 'writer'), await createUser(api, 'revboss', 'admin')];
  const [biz] = await sql`insert into businesses (name, owner_id, status, category) values (${NAME}, ${owner.id}, 'published', 'restaurant') returning id`;
  const w = await loginContext(browser, writer);
  expect((await trpc(w, 'businesses.submitReview', { businessId: biz.id, rating: 5, reviewText: TEXT })).ok).toBe(true);
  const [row] = await sql`select id, moderation_status from business_reviews where business_id = ${biz.id}`;
  expect(['pending', 'flagged']).toContain(row.moderation_status);
  expect((await sql`select 1 from notifications where content = ${TEXT}`).length).toBe(0);
  await page.goto(`${BASE}/business-directory/${biz.id}`, { waitUntil: 'networkidle' });
  await expect(page.getByText(TEXT)).toHaveCount(0);

  const b = await loginContext(browser, boss);
  const admin = await b.newPage();
  await admin.goto(BASE + '/admin/reviews', { waitUntil: 'networkidle' });
  await expect(admin.getByText(TEXT)).toBeVisible();
  const card = admin.getByTestId('review-card').filter({ hasText: TEXT });
  await card.getByRole('button', { name: 'Approve', exact: true }).click();
  await expect(admin.getByText(TEXT)).toHaveCount(0);
  await page.reload({ waitUntil: 'networkidle' });
  await expect(page.getByText(TEXT)).toBeVisible();
  expect((await trpc(w, 'admin.deleteReview', { id: row.id })).code).toBe('FORBIDDEN');

  await admin.getByRole('button', { name: 'On website' }).click();
  await expect(admin.getByText(TEXT)).toBeVisible();
  await card.getByRole('button', { name: 'Delete', exact: true }).click();
  await admin.getByRole('button', { name: 'Yes, delete' }).click();
  await expect(admin.getByText(TEXT)).toHaveCount(0);
  expect((await sql`select 1 from business_reviews where id = ${row.id}`).length).toBe(0);
  await page.reload({ waitUntil: 'networkidle' });
  await expect(page.getByText(TEXT)).toHaveCount(0);
});
