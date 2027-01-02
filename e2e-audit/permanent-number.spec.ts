import { test, expect, request } from '@playwright/test';
import { BASE, createUser, fakeIp, flushRateLimits, loginContext, sql, uniq } from './helpers';
import { trpc } from './trpc';

// One permanent membership number per person, always in the profile, never asked for again.
const phone = () => `050${Math.floor(1_000_000 + Math.random() * 8_999_999)}`;
const place = { uaeArea: 'Musaffah', homeCountry: 'India', homeState: 'Kerala', homePlace: 'Kollam', memberType: 'student', consent: true };
const group = { uaeLocation: 'Musaffah', keralaLocation: 'Kollam', profession: 'Nurse', consent: true };
const shown = (n: number) => `ADM-${String(n).padStart(5, '0')}`;
test.beforeEach(flushRateLimits);

test('website sign-up gives a number that stays in the profile and fills in the card form', async ({ browser }) => {
  test.setTimeout(180_000);
  const api = await request.newContext({ baseURL: BASE });
  const ctx = await loginContext(browser, await createUser(api, 'permno'));
  const page = await ctx.newPage();
  await page.goto(`${BASE}/register`, { waitUntil: 'networkidle' });
  const mobile = phone();
  await page.locator('#reg-name').fill(uniq('Perm Number'));
  await page.locator('#reg-mobile').fill(mobile);
  await page.locator('#reg-area').selectOption('Musaffah');
  await page.locator('#reg-country').fill('India');
  await page.locator('#reg-state').fill('Kerala');
  await page.locator('#reg-place').fill('Kollam');
  await page.getByText('Student', { exact: true }).click();
  await page.getByRole('checkbox').check();
  await page.locator('form button[type=submit]').last().click();
  const number = await page.getByTestId('member-number').innerText({ timeout: 60_000 });
  expect(number).toMatch(/^ADM-\d{5,}$/);
  for (const path of ['/profile', '/dashboard']) {
    await page.goto(BASE + path, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('member-number')).toHaveText(number, { timeout: 60_000 });
  }
  // A new browser on another phone: only the account knows the number.
  await page.evaluate(() => localStorage.clear());
  await page.goto(`${BASE}/adm-llh-privilege-card`, { waitUntil: 'networkidle' });
  await expect(page.locator('#memberNo')).toHaveValue(number, { timeout: 30_000 });
  await expect(page.locator('#whatsapp')).toHaveValue('+971' + mobile.slice(1));
  for (const i of [0, 1, 2]) await page.locator(`#eligibility-${i}`).check();
  await page.locator('#llh-consent').check();
  await page.locator('#register form button[type=submit]').click();
  await expect(page.getByRole('heading', { name: 'Application received' })).toBeVisible({ timeout: 30_000 });
  await page.goto(`${BASE}/profile`, { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('You have applied for the LLH privilege card.')).toBeVisible({ timeout: 60_000 });
  await ctx.close();
});

test('a member from before keeps the same number when it is added to the profile', async ({ browser }) => {
  test.setTimeout(180_000);
  const api = await request.newContext({ baseURL: BASE });
  const whatsappNumber = phone();
  const first = await trpc(api, 'admGroupRegistrations.create', { fullName: uniq('Old Member'), whatsappNumber, ...group }, { ip: fakeIp() });
  const { memberNo } = first.data as { memberNo: number };
  const ctx = await loginContext(browser, await createUser(api, 'permold'));
  const page = await ctx.newPage();
  await page.goto(`${BASE}/profile`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'I already have a number' }).click();
  await page.locator('#claim-number').fill(shown(memberNo));
  await page.locator('#claim-whatsapp').fill('0509999999');
  await page.getByRole('button', { name: 'Save to my profile' }).click();
  await expect(page.getByText('do not match our records')).toBeVisible();
  await page.locator('#claim-whatsapp').fill(whatsappNumber);
  await page.getByRole('button', { name: 'Save to my profile' }).click();
  // Knowing the two numbers is not enough: the account gets nothing until an admin approves.
  await expect(page.getByText('Waiting for approval')).toBeVisible();
  await expect(page.getByTestId('member-number')).toHaveCount(0);
  expect((await trpc(ctx.request, 'admGroupRegistrations.openForEdit', {})).data ?? null).toBeNull();
  expect((await trpc(ctx.request, 'admGroupRegistrations.edit', { changes: { whatsappNumber: '+971501112223' } }, { ip: fakeIp() })).ok).toBe(false);
  const boss = await loginContext(browser, await createUser(api, 'permboss', 'admin'));
  const admin = await boss.newPage();
  await admin.goto(`${BASE}/admin/approvals`, { waitUntil: 'networkidle' });
  await expect(admin.getByText(`Link ${shown(memberNo)} to a website account`)).toBeVisible();
  const [asked] = await sql`select r.id from member_requests r join adm_group_registrations g on g.id = r.registration_id where g.member_no = ${memberNo}`;
  expect((await trpc(boss.request, 'approvals.decide', { kind: 'membership', id: asked.id, approve: true })).ok).toBe(true);
  await page.reload({ waitUntil: 'networkidle' });
  await expect(page.getByTestId('member-number')).toHaveText(shown(memberNo));
  await boss.close();

  // Another account cannot take it.
  const other = await loginContext(browser, await createUser(api, 'permoth'));
  expect((await trpc(other.request, 'admGroupRegistrations.claim', { membershipNumber: shown(memberNo), whatsappNumber })).ok).toBe(false);
  await ctx.close();
  await other.close();
});

test('one WhatsApp number never gets two membership numbers', async ({ browser }) => {
  test.setTimeout(120_000);
  const api = await request.newContext({ baseURL: BASE });
  const whatsappNumber = phone();
  const name = uniq('Same Person');
  const both = await Promise.all([1, 2, 3].map(() => trpc(api, 'admGroupRegistrations.create', { fullName: name, whatsappNumber, ...group }, { ip: fakeIp() })));
  expect(new Set(both.map((r) => (r.data as { memberNo: number }).memberNo)).size).toBe(1);
  expect((await trpc(api, 'admGroupRegistrations.create', { fullName: 'Someone Else', whatsappNumber, ...group }, { ip: fakeIp() })).ok).toBe(false);
  const [r] = await sql`select count(*)::int as n from adm_group_registrations where whatsapp_number = ${'+971' + whatsappNumber.slice(1)}`;
  expect(r.n).toBe(1);

  // Signing up on the website with that number under another name still creates the account, without showing the other person's number.
  const ctx = await loginContext(browser, await createUser(api, 'permclash'));
  const signUp = await trpc(ctx.request, 'members.registerSimple', { name: 'Another Name', mobile: whatsappNumber, ...place });
  expect(signUp.ok, signUp.message).toBe(true);
  expect((signUp.data as { memberNo: number | null }).memberNo).toBeNull();
  // Without signing in nobody can read a number.
  expect((await trpc(api, 'admGroupRegistrations.mine', undefined, { query: true })).ok).toBe(false);
  await ctx.close();
});
