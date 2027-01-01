import { test, expect, request } from '@playwright/test';
import { BASE, createUser, flushRateLimits, hasHorizontalOverflow, loginContext, sql, uniq, uniqMobile, unlabeledControls } from './helpers';
import { trpc } from './trpc';

// Members ask and answer. Nothing is public before an admin approves it, and no name is ever shown.
const Q = `${uniq('Which driving school')} teaches in Malayalam?`;
test.beforeEach(flushRateLimits);
test.afterAll(async () => { await sql`delete from community_questions where title = ${Q}`; });

test('ask, approve, answer, approve, search, take off', async ({ page, browser }) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(BASE + '/ask', { waitUntil: 'networkidle' });
  expect(await hasHorizontalOverflow(page)).toBe(false);
  expect(await unlabeledControls(page)).toEqual([]);
  await page.getByRole('main').getByRole('link', { name: 'Ask a question' }).click();
  await expect(page.getByRole('main').getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login?redirect=/ask/new', { timeout: 30_000 });

  const api = await request.newContext({ baseURL: BASE });
  const [asker, helper, boss] = [await createUser(api, 'asker'), await createUser(api, 'helper'), await createUser(api, 'askboss', 'admin')];
  const a = await loginContext(browser, asker, { width: 360, height: 800 });
  // Only a registered member gets notifications.
  expect((await trpc(a, 'members.registerSimple', { name: 'Private Asker', mobile: uniqMobile(), uaeArea: 'Musaffah', homeCountry: 'India', homeState: 'Kerala', homePlace: 'Kollam', memberType: 'student', consent: true })).ok).toBe(true);
  const me = await a.newPage();
  await me.goto(BASE + '/ask/new', { waitUntil: 'networkidle' });
  expect(await unlabeledControls(me)).toEqual([]);
  await me.getByRole('button', { name: 'Send my question' }).click();
  await expect(me.locator('#ask-title')).toBeFocused();
  await expect(me.getByRole('alert').filter({ hasText: 'at least 10 letters' })).toBeVisible();
  await me.locator('#ask-title').fill(Q);
  await me.locator('#ask-topic').selectOption('travel');
  await me.locator('#ask-details').fill('<b>I live</b> in Musaffah. Call me on 050 123 4567.');
  await me.getByRole('button', { name: 'Send my question' }).click();
  await expect(me.getByTestId('my-ask').filter({ hasText: Q })).toContainText('Waiting for our check', { timeout: 30_000 });
  const [row] = await sql`select * from community_questions where title = ${Q}`;
  expect([row.status, row.details]).toEqual(['pending', 'I live in Musaffah. Call me on 050 123 4567.']);
  expect((await page.goto(`${BASE}/ask/${row.slug}`))!.status()).toBe(404);
  const h = await loginContext(browser, helper, { width: 390, height: 844 });
  expect((await trpc(h, 'ask.answer', { questionId: row.id, text: 'Too early to answer this.' })).code).toBe('NOT_FOUND');

  const b = await loginContext(browser, boss);
  const admin = await b.newPage();
  await admin.goto(BASE + '/admin/approvals', { waitUntil: 'networkidle' });
  const card = admin.getByTestId('approval').filter({ hasText: Q });
  await expect(card).toContainText('a phone or ID number');
  await card.getByRole('button', { name: 'Approve' }).click();
  await expect(card).toHaveCount(0);

  const help = await h.newPage();
  await help.goto(`${BASE}/ask/${row.slug}`, { waitUntil: 'networkidle' });
  expect(await unlabeledControls(help)).toEqual([]);
  await help.locator('#answer-text').fill('The school near the main bus station has Malayalam teachers.');
  await help.getByRole('button', { name: 'Send my answer' }).click();
  await expect(help.getByText('Thank you for helping.')).toBeVisible();
  await page.goto(`${BASE}/ask/${row.slug}`);
  await expect(page.getByTestId('answer')).toHaveCount(0);
  await admin.reload({ waitUntil: 'networkidle' });
  await card.getByRole('button', { name: 'Approve' }).click();
  await expect(card).toHaveCount(0);

  await page.goto(`${BASE}/ask?q=${encodeURIComponent(Q.slice(0, 40))}`);
  await expect(page.getByTestId('question')).toContainText('1answer');
  await page.getByRole('link', { name: Q }).click();
  await expect(page.getByTestId('answer')).toContainText('main bus station', { timeout: 30_000 });
  expect(await hasHorizontalOverflow(page)).toBe(false);
  const html = await page.content();
  expect(html).toContain('"QAPage"');
  for (const secret of ['Private Asker', asker.email, helper.email, asker.id, helper.id]) expect(html).not.toContain(secret);
  await expect(page.getByRole('button', { name: 'Take off the website' })).toHaveCount(0);
  expect((await sql`select 1 from notifications n join members m on m.id = n.member_id where m.user_id = ${asker.id} and n.title like 'New answer:%'`).length).toBe(1);

  // The same question typed again shows the old one.
  await me.goto(BASE + '/ask/new', { waitUntil: 'networkidle' });
  await me.locator('#ask-title').fill(Q);
  await expect(me.getByRole('status').getByRole('link', { name: Q })).toBeVisible();
  // Nobody can delete or hide what is not theirs.
  expect((await trpc(h, 'ask.remove', { kind: 'question', id: row.id })).ok).toBe(false);
  expect((await trpc(h, 'ask.adminHide', { kind: 'question', id: row.id })).code).toBe('FORBIDDEN');

  await admin.goto(`${BASE}/ask/${row.slug}`, { waitUntil: 'networkidle' });
  await admin.locator('article').getByRole('button', { name: 'Take off the website' }).click();
  await admin.getByRole('button', { name: 'Yes, take off the website' }).click();
  await expect.poll(async () => (await sql`select status from community_questions where id = ${row.id}`)[0].status).toBe('rejected');
  expect((await page.goto(`${BASE}/ask/${row.slug}`))!.status()).toBe(404);
});
