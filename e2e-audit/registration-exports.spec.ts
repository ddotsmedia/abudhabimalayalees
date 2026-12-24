import { test, expect, request as pwRequest } from '@playwright/test';
import ExcelJS from 'exceljs';
import { readFile } from 'node:fs/promises';
import { BASE, createUser, flushRateLimits, loginContext, sql, uniq, type TestUser } from './helpers';
import { trpc } from './trpc';

// Owner rules, 23 Dec 2026: one WhatsApp format (+9715XXXXXXXX), and every registration list downloads as Excel and CSV, for admins only.
const NAME = uniq('Export Person');
const PLACE = 'തൃശ്ശൂർ, ചാലക്കുടി';
let admin: TestUser;
let member: TestUser;

test.beforeAll(async () => {
  await flushRateLimits();
  const api = await pwRequest.newContext();
  admin = await createUser(api, 'exp-admin', 'admin');
  member = await createUser(api, 'exp-member');
  const [m] = await sql`insert into adm_group_registrations (full_name, whatsapp_number, uae_location, kerala_location, profession)
    values (${NAME}, '+971501112233', 'Musaffah', ${PLACE}, '=1+1') returning id`;
  await sql`insert into llh_registrations (group_registration_id, full_name, whatsapp_number, uae_location, kerala_location)
    values (${m.id}, ${NAME}, '+971501112233', 'Musaffah', ${PLACE}) on conflict do nothing`;
});

for (const path of ['/adm-group-registration', '/adm-llh-privilege-card']) {
  test(`whatsapp box shows one format on ${path}`, async ({ page }) => {
    await page.goto(BASE + path, { waitUntil: 'networkidle' });
    const box = page.locator('#whatsapp');
    await expect(box).toHaveAttribute('placeholder', '+9715xxxxxxxx');
    await box.pressSequentially('0501234567');
    await expect(box).toHaveValue('+971501234567');
    await box.fill('50 123 4567');
    await expect(box).toHaveValue('+971501234567');
  });
}

const LISTS = [
  { list: 'group-members', path: '/admin/adm-group-registrations' },
  { list: 'llh-card', path: '/admin/llh-registrations' },
  { list: 'website-accounts', path: '/admin/members' },
  { list: 'businesses', path: '/admin/businesses' },
];

for (const { list, path } of LISTS) {
  test(`admin downloads ${list} as Excel and CSV`, async ({ browser }) => {
    const ctx = await loginContext(browser, admin);
    const page = await ctx.newPage();
    await page.goto(BASE + path, { waitUntil: 'networkidle' });
    const download = async (button: string) => {
      const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: button }).click()]);
      return { name: file.suggestedFilename(), body: await readFile(await file.path()) };
    };
    const excel = await download('Export Excel');
    expect(excel.name).toMatch(new RegExp(`^${list}(-pending)?-\\d{4}-\\d\\d-\\d\\d\\.xlsx$`));
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(excel.body as unknown as ArrayBuffer);
    const sheet = book.worksheets[0];
    const csv = await download('Export CSV');
    expect(csv.name).toMatch(/\.csv$/);
    const text = csv.body.toString('utf8');
    expect(text.startsWith('\uFEFF')).toBe(true);

    if (list === 'group-members' || list === 'llh-card') {
      const rows = sheet.getSheetValues().slice(2) as unknown[][];
      const row = rows.find((r) => r[2] === NAME);
      expect(row?.[1]).toMatch(/^ADM-\d{5}$/);
      expect(row?.[3]).toBe('+971501112233');
      expect(row?.[5]).toBe(PLACE);
      expect(row?.[6]).toBe('=1+1'); // plain text, not a formula
      const line = text.split('\n').find((l) => l.includes(NAME));
      expect(line).toContain(',+971501112233,');
      expect(line).toContain(PLACE);
      expect(line).toContain("'=1+1");
    }
    await ctx.close();
  });
}

test('visitors and ordinary members cannot export', async ({ browser }) => {
  const ctx = await loginContext(browser, member);
  const anon = await pwRequest.newContext();
  for (const { list } of LISTS) {
    for (const format of ['csv', 'excel']) {
      expect((await trpc(ctx, 'adminExports.registrations', { list, format })).ok).toBe(false);
      expect((await trpc(anon, 'adminExports.registrations', { list, format })).ok).toBe(false);
    }
  }
  await ctx.close();
});
