import { test, expect } from '@playwright/test';
import { BASE, createUser, hasHorizontalOverflow, sql, uniq, unlabeledControls } from './helpers';
import { request } from '@playwright/test';

const NAME = uniq('Community picnic');
test.afterAll(async () => { await sql`delete from events where title like ${NAME + '%'}`; });

test('the community page shows approved posts, special days and ways to share', async ({ page }) => {
  const u = await createUser(await request.newContext({ baseURL: BASE }), 'community');
  for (const [title, status] of [[NAME, 'published'], [`${NAME} hidden`, 'draft']]) {
    await sql`insert into events (organizer_id, title, slug, description, start_date, end_date, status) values (${u.id}, ${title}, ${uniq('picnic')}, 'A picnic for all families.', now() + interval '3 days', now() + interval '3 days', ${status})`;
  }
  for (const width of [320, 390, 1024, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(`${BASE}/community`, { waitUntil: 'domcontentloaded' });
    expect(await hasHorizontalOverflow(page), `${width}px`).toBe(false);
  }
  expect(await unlabeledControls(page)).toEqual([]);
  await expect(page.getByTestId('feed-item').filter({ hasText: NAME })).toHaveCount(1);
  expect(await page.content()).not.toContain(`${NAME} hidden`);
  expect(await page.content()).not.toContain(u.name);
  await page.goto(`${BASE}/community?show=Event&month=2027-04`);
  await expect(page.getByTestId('feed-item').first()).toContainText('Event');
  await expect(page.getByRole('region', { name: 'Calendar, April 2027' })).toContainText('Vishu');
  for (const label of ['An event', 'A job', 'A room', 'An item', 'A business']) await expect(page.getByRole('region', { name: 'What do you want to share?' }).getByRole('link', { name: label })).toBeVisible();
  // An unknown filter shows everything, not an error.
  expect((await page.goto(`${BASE}/community?show=x&month=9999-99`))!.status()).toBe(200);
});
