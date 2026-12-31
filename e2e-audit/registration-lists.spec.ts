import { test, expect, request, type BrowserContext } from '@playwright/test';
import { BASE, createUser, fakeIp, flushRateLimits, loginContext, sql, uniq } from './helpers';
import { trpc } from './trpc';

// Pending, Approved and Rejected are separate lists, for group members and for the LLH card.
// Letters only: the automatic check marks a name with digits.
const letters = (x: string) => x.replace(/\d/g, (d) => 'abcdefghij'[Number(d)]).replace(/[^a-z]/gi, '');
const TAG = letters(uniq('Listtest'));
const STAMP = String(Date.now()).slice(-5);
const phone = (i: number) => `+97158${STAMP}${String(i).padStart(2, '0')}`;
const who = (i: number) => 'abcdefghij'[i].repeat(2);
let boss: BrowserContext;

test.beforeAll(async ({ browser }) => {
  await flushRateLimits();
  boss = await loginContext(browser, await createUser(await request.newContext({ baseURL: BASE }), 'lists', 'admin'));
  for (let i = 0; i < 6; i++) {
    const name = i === 5 ? `${TAG}  person aa` : `${TAG} Person ${who(i)}`; // the last one repeats the first name
    const [m] = await sql`insert into adm_group_registrations (full_name, whatsapp_number, uae_location, kerala_location, profession) values (${name}, ${phone(i)}, 'Musaffah', 'Kollam', 'Nurse') returning id`;
    await sql`insert into llh_registrations (group_registration_id, full_name, whatsapp_number, uae_location, kerala_location) values (${m.id}, ${name}, ${phone(i)}, 'Musaffah', 'Kollam')`;
  }
});
test.afterAll(async () => {
  await sql`delete from llh_registrations where full_name like ${TAG + '%'}`;
  await sql`delete from adm_group_registrations where full_name like ${TAG + '%'}`;
  await boss.close();
});

for (const [path, table] of [['/admin/adm-group-registrations', 'adm_group_registrations'], ['/admin/llh-registrations', 'llh_registrations']]) {
  test(`separate lists on ${path}`, async () => {
    test.setTimeout(150_000);
    const statuses = async () => (await sql`select status::text as s from ${sql(table)} where full_name like ${TAG + '%'} order by whatsapp_number`).map((r) => r.s);
    const page = await boss.newPage();
    page.on('dialog', (d) => d.accept());
    await page.goto(BASE + path, { waitUntil: 'networkidle' });
    const rows = page.getByTestId('registration');
    const tab = (name: string) => page.getByRole('tab', { name: new RegExp(`^${name}`) });
    await expect(page.getByTestId('registration').first()).toBeVisible(); // the page is ready for typing
    await page.getByLabel('Search').fill(TAG);
    await expect(rows).toHaveCount(6);
    await expect(tab('Pending')).toHaveText('Pending6');

    const chip = (name: string) => page.getByRole('button', { name: new RegExp(`^${name} \\d`) });
    // On the LLH list one more person is marked: the test before this one rejected that membership.
    await expect(chip('Looks right')).toHaveText(/^Looks right [34]$/);
    await tab('Duplicates').click();
    await page.getByLabel('Search duplicates').fill(TAG);
    await expect(page.getByTestId('duplicate-group')).toHaveCount(1);
    await expect(page.getByTestId('duplicate-person')).toHaveCount(2);
    await tab('Pending').click();
    await expect(rows).toHaveCount(6);

    // one person
    await rows.filter({ hasText: `${TAG} Person ${who(1)}` }).getByRole('button', { name: 'Approve' }).click();
    await expect(rows).toHaveCount(5);
    await expect(tab('Approved')).toHaveText('Approved1');
    // chosen people
    for (const n of [2, 3]) await page.getByLabel(`Choose ${TAG} Person ${who(n)}`).check();
    await page.getByRole('button', { name: 'Reject' }).first().click();
    await page.getByRole('button', { name: 'Wrong number' }).click();
    await page.getByRole('button', { name: 'Reject without telling' }).click();
    await expect(rows).toHaveCount(3);
    expect(await statuses()).toEqual(['pending', 'completed', 'rejected', 'rejected', 'pending', 'pending']);

    // everybody, but not someone who registered after the list was loaded
    const [late] = await sql`insert into ${sql(table)} (full_name, whatsapp_number, uae_location, kerala_location ${table.startsWith('adm') ? sql`, profession, submitted_at` : sql`, created_at`}) values (${TAG + ' late one'}, ${phone(9)}, 'x', 'y' ${table.startsWith('adm') ? sql`, 'z', now() + interval '1 minute'` : sql`, now() + interval '1 minute'`}) returning id`;
    await page.getByRole('button', { name: 'Approve all 3' }).click();
    await expect(page.getByText('3 moved to Approved')).toBeVisible();
    expect((await statuses()).filter((s) => s === 'pending')).toHaveLength(1);
    await page.getByRole('button', { name: 'Undo' }).first().click();
    await expect.poll(async () => (await statuses()).filter((s) => s === 'pending').length).toBe(4);
    await sql`delete from ${sql(table)} where id = ${late.id}`;

    await tab('Rejected').click();
    await expect(rows).toHaveCount(2);
    await expect(rows.first()).toContainText('Wrong number');
    await expect(rows.first().getByRole('button', { name: 'Delete' })).toBeVisible();
    await rows.first().getByRole('button', { name: 'Back to Pending' }).click();
    await expect(rows).toHaveCount(1);
    await tab('Approved').click();
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText(`${TAG} Person ${who(1)}`);
    const wa = await rows.first().getByRole('link', { name: /WhatsApp/ }).getAttribute('href');
    expect(wa).toContain(`https://wa.me/${phone(1).slice(1)}?`);
    expect(decodeURIComponent(wa!)).toContain('അംഗീകരിച്ചു');
    await page.close();
  });
}

test('a rejected member has no valid card, and only admins can move people', async ({ browser }) => {
  const api = await request.newContext({ baseURL: BASE, extraHTTPHeaders: { origin: BASE, 'x-real-ip': fakeIp() } });
  const [m] = await sql`insert into adm_group_registrations (full_name, whatsapp_number, uae_location, kerala_location, profession) values (${TAG + ' card'}, ${phone(20)}, 'Musaffah', 'Kollam', 'Nurse') returning id, card_code, member_no`;
  const check = async () => (await (await api.get(`/card/${m.card_code}`)).text()).includes('This is an Abudhabi Malayalees membership card.');
  expect(await check()).toBe(true);
  const move = { kind: 'group', to: 'rejected', target: { ids: [m.id] } };
  const member = await loginContext(browser, await createUser(api, 'listmember'));
  for (const who of [api, member.request]) {
    expect((await trpc(who, 'registrationsAdmin.move', move)).ok).toBe(false);
    expect((await trpc(who, 'registrationsAdmin.list', { kind: 'group' }, { query: true })).ok).toBe(false);
  }
  expect((await trpc(boss.request, 'registrationsAdmin.move', move)).ok).toBe(true);
  expect(await check()).toBe(false);
  const card = await trpc(api, 'llhRegistrations.create', { membershipNumber: `ADM-${String(m.member_no).padStart(5, '0')}`, whatsappNumber: phone(20), consent: true }, { ip: fakeIp() });
  expect(card.ok).toBe(false);
  await member.close();
});
