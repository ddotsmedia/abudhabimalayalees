import { test, expect, request } from '@playwright/test';
import { BASE, createUser, fakeIp, flushRateLimits, loginContext, sql, uniq } from './helpers';
import { trpc } from './trpc';

test.beforeEach(flushRateLimits);
const phone = () => `050${Math.floor(1_000_000 + Math.random() * 8_999_999)}`;

test('a forgotten number comes back, can be saved to a new login, and a shop sees only valid or not', async ({ browser }) => {
  test.setTimeout(150_000);
  const api = await request.newContext({ baseURL: BASE, extraHTTPHeaders: { origin: BASE } });
  const name = uniq('Forgetful Person');
  const mobile = phone();
  const made = await trpc(api, 'admGroupRegistrations.create', { fullName: name, whatsappNumber: mobile, uaeLocation: 'Musaffah', keralaLocation: 'Kollam', profession: 'Nurse', consent: true }, { ip: fakeIp() });
  expect(made.ok, made.message).toBe(true);
  expect((await trpc(api, 'admGroupRegistrations.findNumber', { fullName: 'Someone Else', whatsappNumber: mobile }, { ip: fakeIp() })).ok).toBe(false);

  const ctx = await loginContext(browser, await createUser(api, 'finder'));
  const page = await ctx.newPage();
  await page.goto(`${BASE}/find-my-number`, { waitUntil: 'networkidle' });
  await page.locator('#find-name').fill(name);
  await page.locator('#whatsapp').fill(mobile);
  await page.getByRole('button', { name: 'Show my number' }).click();
  await expect(page.getByTestId('member-number')).toContainText(/ADM-\d{5}/);
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download my card' }).click()]);
  expect(file.suggestedFilename()).toMatch(/membership-card\.png$/);
  const number = (await page.getByTestId('member-number').innerText()).trim();

  await page.goto(`${BASE}/my-card`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: `Save ${number} to my account` }).click();
  // Found by name and number only, so an admin confirms it before the account gets the card.
  await expect(page.getByText('Waiting for approval')).toBeVisible();
  const boss = await loginContext(browser, await createUser(api, 'finderboss', 'admin'));
  const [asked] = await sql`select r.id from member_requests r join adm_group_registrations g on g.id = r.registration_id where g.whatsapp_number = ${'+971' + mobile.slice(1)}`;
  expect((await trpc(boss.request, 'approvals.decide', { kind: 'membership', id: asked.id, approve: true })).ok).toBe(true);
  await boss.close();
  await page.reload({ waitUntil: 'networkidle' });
  await expect(page.getByTestId('digital-card')).toContainText(number);

  const check = async () => {
    await page.goto(`${BASE}/verify-member`, { waitUntil: 'networkidle' });
    await page.locator('#check-number').fill(number);
    await page.getByRole('button', { name: 'Check', exact: true }).click();
    return page.getByTestId('check-result');
  };
  await expect(await check()).toHaveText('Not valid');
  await sql`update adm_group_registrations set status = 'completed' where whatsapp_number = ${'+971' + mobile.slice(1)}`;
  await expect(await check()).toHaveText('Valid member');
  expect(await page.content()).not.toContain(name);
  await ctx.close();
});
