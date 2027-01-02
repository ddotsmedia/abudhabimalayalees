import { test, expect, request } from '@playwright/test';
import { BASE, createUser, fakeIp, flushRateLimits, loginContext, PASSWORD, sql, uniq, uniqMobile } from './helpers';
import { trpc } from './trpc';

// One mobile number and one email = one registration.
const place = { uaeArea: 'Musaffah', homeCountry: 'India', homeState: 'Kerala', homePlace: 'Kollam', memberType: 'student', consent: true };
test.beforeEach(flushRateLimits);

test('a mobile number can belong to one website account only', async ({ browser }) => {
  const api = await request.newContext({ baseURL: BASE });
  const n = uniqMobile();
  const e164 = `+971${n.slice(1)}`;
  const one = await loginContext(browser, await createUser(api, 'dupone'));
  const two = await loginContext(browser, await createUser(api, 'duptwo'));
  expect((await trpc(one, 'members.registerSimple', { name: 'First Person', mobile: n, ...place })).ok).toBe(true);
  // the owner may save again, somebody else may not, however the number is typed
  expect((await trpc(one, 'members.registerSimple', { name: 'First Person', mobile: e164, ...place })).ok).toBe(true);
  for (const mobile of [n, e164, `00971${n.slice(1)}`]) expect((await trpc(two, 'members.registerSimple', { name: 'First Person', mobile, ...place })).code).toBe('CONFLICT');

  // two people at the same moment
  const race = uniqMobile();
  const both = await Promise.all([one, two].map((c, i) => trpc(c, 'members.registerSimple', { name: `Racer ${i ? 'Two' : 'One'}`, mobile: race, ...place })));
  expect(both.filter((r) => r.ok)).toHaveLength(1);
  await one.close();
  await two.close();
});

test('the sign-up form refuses a used mobile number before making an account', async ({ browser, page }) => {
  const api = await request.newContext({ baseURL: BASE });
  const n = uniqMobile();
  const owner = await loginContext(browser, await createUser(api, 'dupform'));
  expect((await trpc(owner, 'members.registerSimple', { name: 'Form Owner', mobile: n, ...place })).ok).toBe(true);
  await owner.close();
  const email = `${uniq('dupnew').replace(/\s/g, '').toLowerCase()}@example.com`;
  await page.goto(BASE + '/register', { waitUntil: 'networkidle' });
  await page.locator('#reg-name').fill('Somebody Else');
  await page.locator('#reg-mobile').fill(n);
  await page.locator('#reg-email').fill(email);
  await page.locator('#reg-password').fill(PASSWORD);
  await page.locator('#reg-area').selectOption('Musaffah');
  await page.locator('#reg-country').fill('India');
  await page.locator('#reg-state').fill('Kerala');
  await page.locator('#reg-place').fill('Kollam');
  await page.locator('input[value="student"]').check({ force: true });
  await page.locator('form input[type="checkbox"]').first().check({ force: true });
  // The button waits for the "I am human" box where that is switched on. The number is checked before that matters, so the form is sent directly.
  await page.locator('form').filter({ has: page.locator('#reg-mobile') }).evaluate((f: HTMLFormElement) => f.requestSubmit());
  await expect(page.locator('#reg-mobile-err')).toContainText('already registered');
  expect((await sql`select 1 from "user" where email = ${email}`).length).toBe(0);
});

test('one WhatsApp number = one group member and one LLH card, also with two taps at once', async () => {
  const api = await request.newContext({ baseURL: BASE });
  const whatsappNumber = `+971${uniqMobile().slice(1)}`;
  const form = { fullName: 'Tap Twice', whatsappNumber, uaeLocation: 'Musaffah', keralaLocation: 'Kollam', profession: 'Nurse', consent: true };
  const taps = await Promise.all([1, 2].map(() => trpc(api, 'admGroupRegistrations.create', form, { ip: fakeIp() })));
  expect(taps.every((t) => t.ok)).toBe(true);
  expect((await trpc(api, 'admGroupRegistrations.create', { ...form, fullName: 'Other Name' }, { ip: fakeIp() })).code).toBe('CONFLICT');
  expect((await sql`select 1 from adm_group_registrations where whatsapp_number = ${whatsappNumber}`).length).toBe(1);

  const { memberNo } = taps[0].data as { memberNo: number };
  const card = { membershipNumber: String(memberNo), whatsappNumber, consent: true };
  const cards = await Promise.all([1, 2].map(() => trpc(api, 'llhRegistrations.create', card, { ip: fakeIp() })));
  expect(cards.filter((c) => c.ok)).toHaveLength(1);
  expect(cards.find((c) => !c.ok)!.code).toBe('CONFLICT');
  expect((await sql`select 1 from llh_registrations where whatsapp_number = ${whatsappNumber}`).length).toBe(1);
});
