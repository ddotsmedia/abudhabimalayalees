import { test, expect, request, type BrowserContext } from '@playwright/test';
import { BASE, createUser, fakeIp, flushRateLimits, loginContext, sql, uniq } from './helpers';
import { trpc } from './trpc';

// Quick review, automatic check, comparing duplicates, details, notes, messages, charts, and what the member sees.
const letters = (x: string) => x.replace(/\d/g, (d) => 'abcdefghij'[Number(d)]).replace(/[^a-z]/gi, '');
const TAG = letters(uniq('Review'));
const STAMP = String(Date.now()).slice(-5);
const phone = (i: number) => `+97156${STAMP}${String(i).padStart(2, '0')}`;
let boss: BrowserContext;

type Row = { id: string; member_no: number };
async function add(kind: 'group' | 'llh', name: string, i: number): Promise<Row> {
  const [m] = await sql`insert into adm_group_registrations (full_name, whatsapp_number, uae_location, kerala_location, profession, submitted_at) values (${name}, ${phone(i)}, 'Musaffah', 'Aluva, Ernakulam', 'Nurse', localtimestamp + make_interval(secs => ${i}::int)) returning id, member_no`;
  if (kind === 'group') return m as Row;
  const [l] = await sql`insert into llh_registrations (group_registration_id, full_name, whatsapp_number, uae_location, kerala_location, created_at) values (${m.id}, ${name}, ${phone(i)}, 'Musaffah', 'Aluva, Ernakulam', localtimestamp + make_interval(secs => ${i}::int)) returning id`;
  return { id: l.id, member_no: m.member_no };
}
const clean = async () => {
  await sql`delete from registration_events where text = ${TAG}`;
  await sql`delete from registration_events where registration_id in (select id from adm_group_registrations where full_name ilike ${TAG + '%'} union select id from llh_registrations where full_name ilike ${TAG + '%'})`;
  await sql`delete from llh_registrations where full_name ilike ${TAG + '%'}`;
  await sql`delete from adm_group_registrations where full_name ilike ${TAG + '%'}`;
};

test.beforeAll(async ({ browser }) => {
  await flushRateLimits();
  boss = await loginContext(browser, await createUser(await request.newContext({ baseURL: BASE }), 'review', 'admin'));
});
test.afterEach(clean);
test.afterAll(() => boss.close());

for (const kind of ['group', 'llh'] as const) {
  const path = kind === 'group' ? '/admin/adm-group-registrations' : '/admin/llh-registrations';
  const table = kind === 'group' ? 'adm_group_registrations' : 'llh_registrations';
  const statusOf = async (id: string) => (await sql`select status::text as s from ${sql(table)} where id = ${id}`)[0].s;

  test(`quick review and messages, ${kind}`, async () => {
    test.setTimeout(150_000);
    const a = await add(kind, `${TAG} Anu`, 1);
    const b = await add(kind, `${TAG} Binu`, 2);
    const c = await add(kind, `${TAG}`, 3); // one word: needs a look
    // Everybody else counts as messaged already, so only this test's people are left.
    await sql`insert into registration_events (kind, registration_id, action, text) select ${kind}, id, 'message', ${TAG} from ${sql(table)} where status = 'completed'`;
    const page = await boss.newPage();
    await page.goto(BASE + path, { waitUntil: 'networkidle' });
    await expect(page.getByTestId('registration').first()).toBeVisible(); // the page is ready for typing
    await page.getByLabel('Search').fill(TAG);
    const rows = page.getByTestId('registration');
    await expect(rows).toHaveCount(3);
    await expect(rows.filter({ hasText: `${TAG} Anu` })).toContainText('Looks right');
    await expect(rows.first()).toContainText('Check the name');

    await page.getByRole('button', { name: 'Quick review' }).click();
    const box = page.getByTestId('quick-review');
    const name = box.getByTestId('review-name');
    await expect(name).toHaveText(`${TAG} Anu`);
    await page.keyboard.press('a');
    await expect(name).toHaveText(`${TAG} Binu`);
    await page.keyboard.press('r');
    await page.keyboard.press('2');
    await expect(box.getByRole('button', { name: 'Reject and tell the member' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(name).toHaveText(TAG);
    expect(await Promise.all([a, b, c].map((r) => statusOf(r.id)))).toEqual(['completed', 'rejected', 'pending']);
    await page.keyboard.press('ArrowLeft');
    await expect(box).toContainText('You rejected this person');
    await page.keyboard.press('a');
    await expect(name).toHaveText(TAG);
    await page.keyboard.press('s');
    await expect(box).toContainText('You have reached the end');
    await box.getByRole('button', { name: 'Finish' }).click();
    await expect(rows).toHaveCount(1);
    expect(await statusOf(b.id)).toBe('completed');

    // both approved people are waiting for a message; opening WhatsApp is remembered
    await page.context().route('https://wa.me/**', (r) => r.fulfill({ body: 'ok' }));
    await page.getByRole('tab', { name: /^Approved/ }).click();
    await page.getByRole('button', { name: /Message approved people/ }).click();
    const list = page.getByTestId('message-list');
    await expect(list.getByTestId('message-name')).toHaveText(`${TAG} Anu`);
    const popup = page.waitForEvent('popup');
    await list.getByRole('link', { name: /WhatsApp/ }).click();
    await (await popup).close();
    await expect(list.getByTestId('message-name')).toHaveText(`${TAG} Binu`);
    await list.getByRole('button', { name: 'Close' }).click();
    await expect(rows.filter({ hasText: `${TAG} Anu` })).toContainText('Messaged');
    await expect(rows.filter({ hasText: `${TAG} Binu` })).not.toContainText('Messaged');
    await page.close();
  });

  test(`duplicates in one place, ${kind}`, async () => {
    test.setTimeout(150_000);
    const one = await add(kind, `${TAG} Twin`, 1);
    const two = await add(kind, `${TAG}  twin`, 2);
    await add(kind, `${TAG} Pair`, 3);
    await add(kind, `${TAG} pair`, 4);
    await sql`update ${sql(table)} set status = 'completed' where id = ${two.id}`;
    const page = await boss.newPage();
    page.on('dialog', (d) => d.accept());
    await page.goto(BASE + path, { waitUntil: 'networkidle' });
    await expect(page.getByTestId('registration').first()).toBeVisible();
    await page.getByRole('tab', { name: /^Duplicates/ }).click();
    await page.getByLabel('Search duplicates').fill(TAG);
    const groups = page.getByTestId('duplicate-group');
    await expect(groups).toHaveCount(2); // the approved twin is listed beside the pending one
    await groups.filter({ hasText: 'Pair' }).getByRole('button', { name: 'They are different people' }).click();
    await expect(groups).toHaveCount(1);
    await groups.getByTestId('duplicate-person').last().getByRole('button', { name: 'Keep this one' }).click();
    await expect(groups).toHaveCount(0);
    expect([await statusOf(one.id), await statusOf(two.id)]).toEqual(['rejected', 'completed']);
    // somebody new with a cleared name brings the group back
    await add(kind, `${TAG} PAIR`, 5);
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByRole('tab', { name: /^Duplicates/ }).click();
    await page.getByLabel('Search duplicates').fill(TAG);
    await expect(groups.getByTestId('duplicate-person')).toHaveCount(3);
    await page.close();
  });

  test(`compare, details and charts, ${kind}`, async () => {
    test.setTimeout(150_000);
    const one = await add(kind, `${TAG} Same`, 1);
    const two = await add(kind, `${TAG}  same`, 2);
    const page = await boss.newPage();
    await page.goto(BASE + path, { waitUntil: 'networkidle' });
    await expect(page.getByTestId('registration').first()).toBeVisible(); // the page is ready for typing
    await page.getByLabel('Search').fill(TAG);
    const rows = page.getByTestId('registration');
    await expect(rows).toHaveCount(2);
    await rows.first().getByRole('button', { name: 'Compare' }).click();
    const cards = page.getByTestId('compare-person');
    await expect(cards).toHaveCount(2);
    await cards.first().getByRole('button', { name: /Keep this one/ }).click();
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText('Looks right');
    expect([await statusOf(one.id), await statusOf(two.id)]).toEqual(['pending', 'rejected']);

    await rows.first().getByRole('button', { name: `${TAG} Same` }).click();
    const panel = page.getByTestId('details');
    await panel.getByLabel('Private note').fill('Called him, all fine');
    await panel.getByRole('button', { name: 'Save note' }).click();
    await expect(panel).toContainText('Note: Called him, all fine');
    await panel.getByRole('button', { name: 'Approve' }).click();
    await expect(rows).toHaveCount(0);

    await page.getByRole('button', { name: 'Show charts' }).click();
    await expect(page.getByTestId('progress')).toContainText('Ernakulam');
    await expect(page.getByTestId('progress')).toContainText('Musaffah');

    // deleting a person deletes the notes too
    await trpc(boss.request, kind === 'group' ? 'admGroupRegistrations.adminDelete' : 'llhRegistrations.adminDelete', { id: one.id });
    expect((await sql`select 1 from registration_events where registration_id = ${one.id}`).length).toBe(0);
    await page.close();
  });
}

test('the LLH badge belongs to the right person, and members see their own status but never the reason', async ({ browser }) => {
  const plain = await add('group', `${TAG} Plain`, 1);
  await add('llh', `${TAG} Card`, 2);
  const res = await trpc(boss.request, 'registrationsAdmin.list', { kind: 'group', search: TAG }, { query: true });
  const items = (res.data as { items: { id: string; other: string | null }[] }).items;
  expect(items.find((i) => i.id === plain.id)!.other).toBeNull();
  expect(items.find((i) => i.id !== plain.id)!.other).toBe('pending');

  const api = await request.newContext({ baseURL: BASE, extraHTTPHeaders: { origin: BASE, 'x-real-ip': fakeIp() } });
  const user = await createUser(api, 'reviewmember');
  const member = await loginContext(browser, user);
  expect((await trpc(member, 'admGroupRegistrations.claim', { membershipNumber: String(plain.member_no), whatsappNumber: phone(1) })).data).toMatchObject({ waiting: true });
  const [asked] = await sql`select id from member_requests where registration_id = ${plain.id}`;
  expect((await trpc(boss.request, 'approvals.decide', { kind: 'membership', id: asked.id, approve: true })).ok).toBe(true);
  const page = await member.newPage();
  await page.goto(`${BASE}/my-card`);
  await expect(page.getByTestId('member-status')).toHaveText('Waiting for approval');
  await trpc(boss.request, 'registrationsAdmin.move', { kind: 'group', to: 'rejected', reason: 'Secret reason', target: { ids: [plain.id] } });
  const mine = await trpc(member, 'admGroupRegistrations.mine', undefined, { query: true });
  expect(JSON.stringify(mine.data)).toContain('rejected');
  expect(JSON.stringify(mine.data)).not.toContain('Secret');
  await page.reload();
  await expect(page.getByTestId('member-status')).toHaveText('Not approved');

  const id = { kind: 'group', id: plain.id };
  for (const caller of [api, member]) {
    for (const [proc, input, query] of [['queue', { kind: 'group' }, true], ['toMessage', { kind: 'group', status: 'completed' }, true], ['edit', { ...id, changes: { fullName: 'Hacked Name' } }, false], ['duplicates', id, true], ['details', id, true], ['progress', { kind: 'group' }, true], ['log', { ...id, action: 'message' }, false]] as const) {
      const r = await trpc(caller, `registrationsAdmin.${proc}`, input, { query });
      expect(['UNAUTHORIZED', 'FORBIDDEN'], proc).toContain(r.code);
    }
  }
  await member.close();
});
