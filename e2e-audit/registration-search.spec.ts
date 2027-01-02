import { test, expect, request, type BrowserContext } from '@playwright/test';
import { BASE, createUser, flushRateLimits, hasHorizontalOverflow, loginContext, sql, uniq, unlabeledControls } from './helpers';
import { trpc } from './trpc';

// Admins find a person by number, name, place, job, membership number and more.
const TAG = uniq('Findme').replace(/[^a-z]/gi, '');
const S = String(Date.now()).slice(-6);
const PHONE = `+97156${S}1`;
let boss: BrowserContext;
let no = 0;
test.beforeAll(async ({ browser }) => {
  await flushRateLimits();
  boss = await loginContext(browser, await createUser(await request.newContext({ baseURL: BASE }), 'search', 'admin'));
  const [a] = await sql`insert into adm_group_registrations (full_name, whatsapp_number, uae_location, kerala_location, profession, submitted_at) values (${TAG + ' Sherin'}, ${PHONE}, 'Mussafah shabiya 10', 'തിരൂർ, മലപ്പുറം', 'Crane operator', now() - interval '40 days') returning id, member_no`;
  no = a.member_no;
  await sql`insert into llh_registrations (group_registration_id, full_name, whatsapp_number, uae_location, kerala_location) values (${a.id}, ${TAG + ' Sherin'}, ${PHONE}, 'Mussafah shabiya 10', 'തിരൂർ, മലപ്പുറം')`;
  await sql`insert into adm_group_registrations (full_name, whatsapp_number, uae_location, kerala_location, profession, status) values (${TAG + ' Second'}, ${`+97156${S}2`}, 'MBZ Zone 2', 'Vadakara, Calicut', 'Nurse', 'completed')`;
});
test.afterAll(async () => {
  await sql`delete from llh_registrations where full_name like ${TAG + '%'}`;
  await sql`delete from adm_group_registrations where full_name like ${TAG + '%'}`;
  await boss.close();
});

const names = async (kind: 'group' | 'llh', f: object) => {
  const r = await trpc(boss, 'registrationsAdmin.list', { kind, page: 1, pageSize: 100, ...f }, { query: true });
  expect(r.ok, `${JSON.stringify(f)} ${r.message}`).toBe(true);
  return (r.data as { items: { fullName: string }[] }).items.map((x) => x.fullName).filter((n) => n.startsWith(TAG)).map((n) => n.slice(TAG.length + 1)).sort();
};

test('one box finds a number in any format, several words, a job and a membership number', async () => {
  const local = `056${S}1`;
  for (const search of [PHONE, local, `${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`, `+971 ${local.slice(1, 3)} ${local.slice(3)}`, `00971${local.slice(1)}`, `${TAG} mussafah`, `crane ${TAG}`, `${TAG}, മലപ്പുറം`, `ADM-${String(no).padStart(5, '0')}`]) {
    expect(await names('group', { search }), search).toContain('Sherin');
    expect(await names('llh', { search }), `card: ${search}`).toContain('Sherin');
  }
  expect(await names('group', { search: `${TAG} dubai` })).toEqual([]);
});

test('advanced fields work alone and together, on both lists', async () => {
  const both = ['Second', 'Sherin'];
  const cases: [object, string[]][] = [
    [{}, both], [{ phone: `56${S}` }, both], [{ phone: `${S}1` }, ['Sherin']], [{ memberFrom: no, memberTo: no }, ['Sherin']], [{ memberFrom: no + 1 }, ['Second']],
    [{ area: 'Musaffah' }, ['Sherin']], [{ area: 'Mohammed Bin Zayed City' }, ['Second']], [{ district: 'Malappuram' }, ['Sherin']], [{ district: 'Kozhikode' }, ['Second']], [{ place: 'vadakara' }, ['Second']],
    [{ profession: 'crane' }, ['Sherin']], [{ other: 'none' }, ['Second']], [{ other: 'pending' }, ['Sherin']], [{ account: false }, both], [{ account: true }, []], [{ from: '2026-01-01', to: new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10) }, ['Sherin']],
    [{ area: 'Musaffah', district: 'Kozhikode' }, []],
  ];
  for (const [f, want] of cases) expect(await names('group', { name: TAG, ...f }), JSON.stringify(f)).toEqual(want);
  for (const f of [{ memberFrom: no, memberTo: no }, { profession: 'crane' }, { district: 'Malappuram' }, { other: 'pending' }, { account: false }]) expect(await names('llh', { name: TAG, ...f }), JSON.stringify(f)).toEqual(['Sherin']);
  expect(await names('llh', { name: TAG, other: 'none' })).toEqual([]);
  for (const bad of [{ area: "x' or 1=1" }, { from: 'yesterday' }, { memberFrom: 0 }]) expect((await trpc(boss, 'registrationsAdmin.list', { kind: 'group', ...bad }, { query: true })).ok).toBe(false);
});

test('area and district find the same people as the charts count', async () => {
  const { areas, districts } = (await trpc(boss, 'registrationsAdmin.progress', { kind: 'group' }, { query: true })).data as Record<'areas' | 'districts', { name: string; count: number }[]>;
  const known = async (f: object) => { const d = (await trpc(boss, 'registrationsAdmin.list', { kind: 'group', ...f }, { query: true })).data as { counts: Record<string, number> } | undefined; return d && d.counts.pending + d.counts.contacted + d.counts.completed; };
  let compared = 0;
  for (const [key, list] of [['area', areas], ['district', districts]] as const) for (const g of list) { const n = await known({ [key]: g.name }); if (n !== undefined) { expect(n, g.name).toBe(g.count); compared++; } }
  expect(compared).toBeGreaterThan(3);
});

test('the panel on a phone: search, chips, and "found in" another list', async () => {
  const page = await boss.newPage();
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(BASE + '/admin/adm-group-registrations', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Advanced search' }).click();
  const form = page.locator('#advanced-search');
  expect(await hasHorizontalOverflow(page)).toBe(false);
  expect((await unlabeledControls(page)).filter((x) => !x.includes('checkbox'))).toEqual([]);
  await form.getByLabel('Membership number from').fill('abc');
  await form.getByRole('button', { name: 'Search' }).click();
  await expect(form.getByRole('alert')).toContainText('ADM-00167');
  await form.getByLabel('Membership number from').fill('');
  await form.getByLabel('Name', { exact: true }).fill(TAG);
  await form.getByLabel('District in Kerala').selectOption('Kozhikode');
  await form.getByRole('button', { name: 'Search' }).click();
  await expect(page.getByText('Nobody matches.')).toBeVisible();
  await page.getByRole('button', { name: 'Found in Approved: 1' }).click();
  await expect(page.getByTestId('registration')).toContainText(`${TAG} Second`);
  await page.getByRole('button', { name: 'Remove District' }).click();
  await page.getByRole('tab', { name: /^Pending/ }).click();
  await expect(page.getByTestId('registration')).toContainText(`${TAG} Sherin`);
  await page.setViewportSize({ width: 1300, height: 900 });
  await page.close();
});
