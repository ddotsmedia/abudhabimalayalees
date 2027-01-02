import { test, expect, request, type BrowserContext } from '@playwright/test';
import { BASE, createUser, fakeIp, flushRateLimits, loginContext, sql, uniqMobile } from './helpers';
import { trpc } from './trpc';

// Members correct their own details; admins correct anybody's; a rejected member is told why and can fix it.
const e164 = () => `+971${uniqMobile().slice(1)}`;
let boss: BrowserContext;
test.beforeAll(async ({ browser }) => { boss = await loginContext(browser, await createUser(await request.newContext({ baseURL: BASE }), 'editboss', 'admin')); });
test.beforeEach(flushRateLimits);
test.afterAll(() => boss.close());

type Made = { id: string; memberNo: number; editToken: string | null };
const details = (whatsappNumber: string, fullName = 'Edit Person') => ({ fullName, whatsappNumber, uaeLocation: 'Musaffah', keralaLocation: 'Aluva, Ernakulam', profession: 'Nurse', consent: true });
async function register(whatsappNumber = e164(), card = true) {
  const api = await request.newContext({ baseURL: BASE });
  const made = (await trpc(api, 'admGroupRegistrations.create', details(whatsappNumber), { ip: fakeIp() })).data as Made;
  if (card) expect((await trpc(api, 'llhRegistrations.create', { membershipNumber: String(made.memberNo), whatsappNumber, consent: true }, { ip: fakeIp() })).ok).toBe(true);
  return { api, whatsappNumber, ...made };
}
const member = async (id: string) => (await sql`select * from adm_group_registrations where id = ${id}`)[0];
const cardOf = async (id: string) => (await sql`select * from llh_registrations where group_registration_id = ${id}`)[0];

test('after registering, the same phone can open and correct everything', async ({ page }) => {
  const [first, second] = [e164(), e164()];
  await page.goto(BASE + '/adm-group-registration', { waitUntil: 'networkidle' });
  for (const [id, v] of [['fullName', 'Wrong Name'], ['whatsapp', first], ['area', 'Musaffah'], ['country', 'India'], ['state', 'Kerala'], ['place', 'Aluva'], ['profession', 'Nurse']]) await page.locator(`#${id}`).fill(v);
  await page.locator('#adm-consent').check();
  await page.locator('form button[type="submit"]').click();
  await expect(page.getByTestId('member-number')).toBeVisible();
  const number = await page.getByTestId('member-number').innerText();
  await sql`update adm_group_registrations set status = 'completed' where whatsapp_number = ${first}`;

  await page.locator('main a[href="/edit-registration"]').click();
  await expect(page.locator('#fullName')).toHaveValue('Wrong Name');
  await expect(page.locator('#place')).toHaveValue('Aluva');
  await expect(page.locator('#country')).toHaveValue('India');
  await page.locator('#fullName').fill('Right Name');
  await page.locator('#whatsapp').fill(second);
  await page.locator('form button[type="submit"]').click();
  await expect(page.getByTestId('member-number')).toHaveText(number);
  const [m] = await sql`select * from adm_group_registrations where whatsapp_number = ${second}`;
  expect([m.full_name, m.kerala_location, m.status]).toEqual(['Right Name', 'Aluva, Kerala, India', 'pending']); // checked again by an admin
  const [log] = await sql`select text, admin_id from registration_events where registration_id = ${m.id} and action = 'edited'`;
  expect(log.text).toContain('Name: Wrong Name → Right Name');
  await page.reload();
  await expect(page.locator('#whatsapp')).toHaveValue(second);
});

test('on another device the two numbers are needed, nothing saved is shown, and the WhatsApp number stays', async ({ page }) => {
  const r = await register();
  await sql`update adm_group_registrations set status = 'completed' where id = ${r.id}`;
  await page.goto(BASE + '/edit-registration', { waitUntil: 'networkidle' });
  await page.locator('#memberNo').fill(`ADM-${r.memberNo}`);
  await page.locator('#whatsapp').fill(r.whatsappNumber);
  await page.locator('#area').fill('Baniyas');
  await page.locator('form button[type="submit"]').click();
  await expect(page.getByRole('heading', { name: 'Sent for approval' })).toBeVisible();
  expect((await member(r.id)).uae_location).toBe('Musaffah'); // two numbers alone change nothing
  const [asked] = await sql`select id from member_requests where registration_id = ${r.id}`;
  expect((await trpc(boss, 'approvals.decide', { kind: 'membership', id: asked.id, approve: true })).ok).toBe(true);
  const m = await member(r.id);
  expect([m.full_name, m.uae_location, m.status]).toEqual(['Edit Person', 'Baniyas', 'completed']); // a new place needs no new check
  expect((await cardOf(r.id)).uae_location).toBe('Baniyas');

  const proof = { membershipNumber: String(r.memberNo), whatsappNumber: r.whatsappNumber };
  await trpc(r.api, 'admGroupRegistrations.edit', { proof, changes: { whatsappNumber: e164(), profession: 'Doctor' } }, { ip: fakeIp() });
  expect((await member(r.id)).whatsapp_number).toBe(r.whatsappNumber);
  // no key, a false key, or registering again with the same name and number: nothing is shown
  const again = (await trpc(r.api, 'admGroupRegistrations.create', details(r.whatsappNumber), { ip: fakeIp() })).data as Made;
  expect(again.editToken).toBeNull();
  for (const token of [undefined, `${r.id}.wrong`, r.id]) {
    expect((await trpc(r.api, 'admGroupRegistrations.openForEdit', { token })).data ?? null).toBeNull();
    expect((await trpc(r.api, 'admGroupRegistrations.edit', { token, changes: { fullName: 'Hacked Name' } }, { ip: fakeIp() })).code).toBe('NOT_FOUND');
  }
  // guessing the membership number for a known phone stops, whatever address it comes from
  const codes: (string | undefined)[] = [];
  for (let i = 0; i < 7; i++) codes.push((await trpc(r.api, 'admGroupRegistrations.edit', { proof: { ...proof, membershipNumber: String(900000 + i) }, changes: { fullName: 'Hacked Name' } }, { ip: fakeIp() })).code);
  expect(codes.at(-1)).toBe('TOO_MANY_REQUESTS');
});

test("nobody can take another member's number", async () => {
  const [a, b] = [await register(), await register()];
  expect((await trpc(a.api, 'admGroupRegistrations.edit', { token: a.editToken, changes: { whatsappNumber: b.whatsappNumber } }, { ip: fakeIp() })).code).toBe('CONFLICT');
  expect((await trpc(boss, 'registrationsAdmin.edit', { kind: 'llh', id: (await cardOf(a.id)).id, changes: { whatsappNumber: b.whatsappNumber } })).code).toBe('CONFLICT');
  expect((await member(a.id)).whatsapp_number).toBe(a.whatsappNumber);
});

test('an admin corrects details in both lists without moving the person', async () => {
  test.setTimeout(90_000);
  const r = await register();
  await sql`update adm_group_registrations set status = 'completed' where id = ${r.id}`;
  const page = await boss.newPage();
  await page.goto(BASE + '/admin/llh-registrations', { waitUntil: 'networkidle' });
  await expect(page.getByTestId('registration').first()).toBeVisible();
  await page.getByLabel('Search').fill(r.whatsappNumber);
  await expect(page.getByTestId('registration')).toHaveCount(1);
  await page.getByTestId('registration').getByRole('button', { name: 'Edit Person' }).click();
  const panel = page.getByTestId('details');
  await panel.getByRole('button', { name: 'Edit details' }).click();
  await panel.getByLabel('Name').fill('Corrected Person');
  await panel.getByRole('button', { name: 'Save details' }).click();
  await expect(panel).toContainText('Details corrected: Name: Edit Person → Corrected Person');
  expect([(await member(r.id)).full_name, (await member(r.id)).status, (await cardOf(r.id)).full_name]).toEqual(['Corrected Person', 'completed', 'Corrected Person']);
  await page.close();
});

test('a rejected member is told why, gets a notification, and can correct it', async ({ browser }) => {
  test.setTimeout(120_000);
  const r = await register(undefined, false);
  const user = await createUser(r.api, 'edittold');
  const ctx = await loginContext(browser, user);
  await sql`insert into members (user_id, name) values (${user.id}, 'Edit Person') on conflict (user_id) do nothing`;
  await sql`update adm_group_registrations set user_id = ${user.id} where id = ${r.id}`;

  const admin = await boss.newPage();
  await admin.goto(BASE + '/admin/adm-group-registrations', { waitUntil: 'networkidle' });
  await expect(admin.getByTestId('registration').first()).toBeVisible();
  await admin.getByLabel('Search').fill(r.whatsappNumber);
  await expect(admin.getByTestId('registration')).toHaveCount(1);
  await admin.getByTestId('registration').getByRole('button', { name: 'Reject' }).click();
  await admin.getByRole('button', { name: 'Wrong or incomplete name' }).click();
  await admin.getByLabel(/Note to the member/).fill('Please write your full name.');
  await admin.getByRole('button', { name: 'Reject and tell the member' }).click();
  await expect(admin.getByTestId('registration')).toHaveCount(0);
  await admin.getByRole('tab', { name: /^Rejected/ }).click();
  const row = admin.getByTestId('registration');
  await expect(row).toContainText('Please write your full name.');
  expect(decodeURIComponent((await row.getByRole('link', { name: /WhatsApp/ }).getAttribute('href'))!)).toContain('Please write your full name.');
  await expect(admin.getByRole('button', { name: /Tell rejected people/ })).toBeVisible();

  const [n] = await sql`select n.content from notifications n join members m on m.id = n.member_id where m.user_id = ${user.id}`;
  expect(n.content).toBe('Please write your full name.');
  const mine = JSON.stringify((await trpc(ctx, 'admGroupRegistrations.mine', undefined, { query: true })).data);
  expect(mine).toContain('Please write your full name.');
  expect(mine).not.toContain('Wrong or incomplete name');

  const page = await ctx.newPage();
  await page.goto(BASE + '/edit-registration', { waitUntil: 'networkidle' });
  await expect(page.getByTestId('rejection-note')).toContainText('Please write your full name.');
  await page.locator('#fullName').fill('Edit Person Full');
  await page.locator('form button[type="submit"]').click();
  await expect(page.getByTestId('member-number')).toBeVisible();
  expect((await member(r.id)).status).toBe('pending');
  await admin.getByRole('tab', { name: /^Pending/ }).click();
  await admin.reload({ waitUntil: 'networkidle' });
  await admin.getByLabel('Search').fill(r.whatsappNumber);
  await expect(admin.getByTestId('registration')).toHaveCount(1);
  await expect(admin.getByTestId('registration')).toContainText('Details changed by member');

  // rejected without a note: only an admin can bring the person back
  await trpc(boss, 'registrationsAdmin.move', { kind: 'group', to: 'rejected', reason: 'Not genuine', target: { ids: [r.id] } });
  expect((await trpc(ctx, 'admGroupRegistrations.edit', { changes: { fullName: 'Again Person' } })).code).toBe('FORBIDDEN');
  await admin.close();
  await ctx.close();
});
