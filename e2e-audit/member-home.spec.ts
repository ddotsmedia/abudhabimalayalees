import { test, expect, request } from '@playwright/test';
import { BASE, createUser, hasHorizontalOverflow, loginContext, sql, uniq, uniqMobile } from './helpers';

const TAG = uniq('Home page');
test.afterAll(async () => { await sql`delete from jobs where title like ${TAG + '%'}`; await sql`delete from adm_group_registrations where full_name like ${TAG + '%'}`; });

test('My page shows the next step, the number, and only my own posts', async ({ browser, page }) => {
  test.setTimeout(120_000);
  await page.goto(BASE + '/dashboard');
  await expect(page).toHaveURL(/\/login/);
  const api = await request.newContext({ baseURL: BASE });
  const [me, other] = [await createUser(api, 'homeme'), await createUser(api, 'homeother')];
  for (const [who, name, status] of [[me, 'waiting', 'draft'], [me, 'live', 'published'], [other, 'not mine', 'published']] as const) {
    await sql`insert into jobs (poster_id, title, company, description, status) values (${who.id}, ${`${TAG} ${name}`}, 'Home Co', 'A test job for my page.', ${status})`;
  }
  const ctx = await loginContext(browser, me, { width: 320, height: 800 });
  const p = await ctx.newPage();
  await p.goto(BASE + '/dashboard', { waitUntil: 'networkidle' });
  expect(await hasHorizontalOverflow(p)).toBe(false);
  const posts = p.getByTestId('my-post');
  await expect(posts).toHaveCount(2);
  await expect(posts.filter({ hasText: 'waiting' })).toContainText('Waiting for our check');
  await expect(posts.filter({ hasText: 'waiting' }).getByRole('link')).toHaveCount(0);
  await expect(posts.filter({ hasText: 'live' })).toContainText('On the website');
  const steps = p.getByRole('region', { name: 'Your steps' });
  await expect(steps.getByRole('link', { name: 'Join now' })).toBeVisible();

  const [row] = await sql`insert into adm_group_registrations (full_name, whatsapp_number, uae_location, kerala_location, profession, user_id) values (${TAG}, ${'+971' + uniqMobile().slice(1)}, 'Musaffah', 'Kollam', 'Nurse', ${me.id}) returning id`;
  await p.reload({ waitUntil: 'networkidle' });
  await expect(p.getByTestId('member-number')).toBeVisible();
  await expect(steps).toContainText('Our team checks your details.');
  await expect(steps.getByRole('link', { name: 'Apply now' })).toBeVisible();
  await sql`update adm_group_registrations set status = 'completed' where id = ${row.id}`;
  await p.reload({ waitUntil: 'networkidle' });
  await expect(steps).not.toContainText('Our team checks your details.');
  await p.getByRole('link', { name: 'More tools' }).click();
  await expect(p.getByRole('heading', { name: 'More tools' })).toBeVisible({ timeout: 30_000 });
  await ctx.close();
});
