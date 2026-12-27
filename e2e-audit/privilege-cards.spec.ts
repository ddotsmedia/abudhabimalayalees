import { test, expect, request } from '@playwright/test';
import { BASE, createUser, fakeIp, flushRateLimits, loginContext, sql, uniq } from './helpers';
import { trpc } from './trpc';

test.beforeEach(flushRateLimits);
const phone = () => `050${Math.floor(1_000_000 + Math.random() * 8_999_999)}`;

test('an admin adds a card, a member applies with consent, gets approved and downloads it', async ({ browser }) => {
  test.setTimeout(200_000);
  const api = await request.newContext({ baseURL: BASE, extraHTTPHeaders: { origin: BASE } });
  const boss = await createUser(api, 'cardadmin');
  await sql`update "user" set role = 'admin' where email = ${boss.email}`;
  const admin = await (await loginContext(browser, boss)).newPage();
  const company = uniq('Good Optics');
  await admin.goto(`${BASE}/admin/privilege-cards`, { waitUntil: 'networkidle' });
  await admin.getByRole('button', { name: 'Add a card' }).click();
  await admin.getByLabel('Company').fill(company);
  await admin.getByLabel('Benefit').fill('20% off glasses');
  await admin.getByLabel('Extra question to ask (optional)').fill('Family members?');
  await admin.getByLabel('Show on the website').check();
  await admin.getByRole('button', { name: 'Save card' }).click();
  await expect(admin.getByTestId('admin-card').filter({ hasText: company })).toBeVisible();

  const ctx = await loginContext(browser, await createUser(api, 'applicant'));
  const name = uniq('Card Applicant');
  const made = await trpc(ctx.request, 'admGroupRegistrations.create', { fullName: name, whatsappNumber: phone(), uaeLocation: 'Musaffah', keralaLocation: 'Kollam', profession: 'Nurse', consent: true }, { ip: fakeIp() });
  expect(made.ok, made.message).toBe(true);
  const page = await ctx.newPage();
  await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' });
  await expect(page.getByTestId('new-card-alert')).toBeVisible();
  await page.goto(`${BASE}/privilege-cards`, { waitUntil: 'networkidle' });
  const offer = page.getByTestId('offer-card').filter({ hasText: company });
  await offer.getByRole('button', { name: 'Apply', exact: true }).click();
  await offer.getByLabel('Family members?').fill('3');
  await offer.getByRole('checkbox').check();
  await offer.getByRole('button', { name: 'Send application' }).click();
  const own = page.getByTestId('my-card').filter({ hasText: company });
  await expect(own).toContainText('Waiting for approval');

  await page.goto(`${BASE}/my-details`, { waitUntil: 'networkidle' });
  await expect(page.getByTestId('my-details')).toContainText(name);
  await expect(page.getByTestId('my-details')).toContainText('Musaffah');
  await page.getByRole('button', { name: 'Change my answer' }).click();
  await page.getByLabel('Family members?').fill('4');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByTestId('my-application')).toContainText('4');
  await page.getByRole('link', { name: 'Edit my details' }).click();
  await expect(page.locator('#fullName')).toHaveValue(name);
  await page.goto(`${BASE}/privilege-cards`, { waitUntil: 'networkidle' });

  await admin.reload({ waitUntil: 'networkidle' });
  const row = admin.getByTestId('admin-card').filter({ hasText: company });
  await row.getByRole('button', { name: 'Applications' }).click();
  await expect(row.getByTestId('application')).toContainText(name);
  const [csv] = await Promise.all([admin.waitForEvent('download'), row.getByRole('button', { name: 'Export for Excel (CSV)' }).click()]);
  expect(csv.suggestedFilename()).toMatch(/applications\.csv$/);
  await row.getByRole('button', { name: 'Approve', exact: true }).click();
  await expect(row.getByTestId('application')).toContainText('Approved');

  await page.reload({ waitUntil: 'networkidle' });
  await expect(own).toContainText('Approved');
  const [picture] = await Promise.all([page.waitForEvent('download'), own.getByRole('button', { name: 'Download card' }).click()]);
  expect(picture.suggestedFilename()).toMatch(/privilege-card\.png$/);

  // A visitor sees the card but no applicant, and cannot read the applications.
  const visitor = await request.newContext({ baseURL: BASE, extraHTTPHeaders: { origin: BASE } });
  const html = await (await visitor.get('/privilege-cards')).text();
  expect(html).not.toContain(name);
  const [{ id }] = await sql`select id from privilege_cards where company = ${company}`;
  expect((await trpc(visitor, 'privilegeCards.adminApplications', { cardId: id }, { query: true })).ok).toBe(false);
  expect((await trpc(ctx.request, 'privilegeCards.adminApplications', { cardId: id }, { query: true })).ok).toBe(false);
  await sql`delete from privilege_cards where id = ${id}`;
  await ctx.close();
});
