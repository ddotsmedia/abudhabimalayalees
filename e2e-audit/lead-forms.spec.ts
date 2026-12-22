import { test, expect, request as pwRequest, type APIRequestContext } from '@playwright/test';
import { sql, createUser, loginContext, flushRateLimits, fakeIp, BASE, BAD_INPUTS, PHONES, type TestUser } from './helpers';
import { trpc } from './trpc';
import { emiratesIdFields } from './emirates-id';

// Public lead-capture flows: ADM group registration, LLH privilege card, business inquiry.
let api: APIRequestContext;
let admin: TestUser;
let member: TestUser;

test.beforeAll(async () => {
  api = await pwRequest.newContext();
  await flushRateLimits();
  admin = await createUser(api, 'lead-admin', 'admin');
  member = await createUser(api, 'lead-member');
});

type Lead = { flow: string; create: string; list: string; setStatus: string; del: string; table: string; valid: () => Record<string, unknown>; phoneKey: string; nameKey: string; col: string };
const area = { uaeLocation: 'Musaffah', keralaLocation: 'Kollam' };
const LEADS: Lead[] = [
  { flow: 'adm-group', create: 'admGroupRegistrations.create', list: 'admGroupRegistrations.adminListAll', setStatus: 'admGroupRegistrations.adminUpdateStatus', del: 'admGroupRegistrations.adminDelete', table: 'adm_group_registrations', phoneKey: 'whatsappNumber', nameKey: 'fullName', col: 'whatsapp_number',
    valid: () => ({ fullName: 'Audit Person', whatsappNumber: '0501234567', ...area, profession: 'Engineer', consent: true }) },
  { flow: 'llh-card', create: 'llhRegistrations.create', list: 'llhRegistrations.adminListAll', setStatus: 'llhRegistrations.adminUpdateStatus', del: 'llhRegistrations.adminDelete', table: 'llh_registrations', phoneKey: 'whatsappNumber', nameKey: 'fullName', col: 'whatsapp_number',
    valid: () => ({ fullName: `Audit Person ${Math.random().toString(36).slice(2, 8)}`, whatsappNumber: `05012${Math.floor(10000 + Math.random() * 89999)}`, ...area, consent: true }) },
];

for (const L of LEADS) {
  test.describe(L.flow, () => {
    test(`${L.flow} :: c :: bad phone formats are rejected server-side`, async () => {
      for (const bad of PHONES.bad) {
        const r = await trpc(api, L.create, { ...L.valid(), [L.phoneKey]: bad });
        expect(r.ok, `accepted bad phone "${bad}"`).toBe(false);
      }
    });
    test(`${L.flow} :: c :: too-long and script-tag input is rejected or neutralised`, async () => {
      const long = await trpc(api, L.create, { ...L.valid(), [L.nameKey]: BAD_INPUTS.long });
      expect(long.ok, 'accepted 6000-char name').toBe(false);
      const xss = await trpc(api, L.create, { ...L.valid(), [L.nameKey]: BAD_INPUTS.script });
      if (xss.ok) {
        const [row] = await sql.unsafe(`select ${L.col.replace('whatsapp_number', 'full_name')} as v from ${L.table} order by 1 limit 50`);
        const stored = await sql.unsafe(`select full_name from ${L.table} where full_name ilike '%<script%'`);
        expect(stored.length, 'script tag stored verbatim (not rejected, not stripped)').toBe(0);
        void row;
      }
    });
    test(`${L.flow} :: b :: empty payload is rejected server-side`, async () => {
      const r = await trpc(api, L.create, {});
      expect(r.ok).toBe(false);
      expect(r.code).toBe('BAD_REQUEST');
    });
    test(`${L.flow} :: d :: valid submit creates a pending row with a normalised phone`, async () => {
      const input = L.valid();
      const r = await trpc(api, L.create, input);
      expect(r.ok, r.message).toBe(true);
      const rows = await sql.unsafe(`select status, ${L.col} as phone from ${L.table} where id = '${(r.data as { id: string }).id}'`);
      expect(rows.length).toBe(1);
      expect(rows[0].status).toBe('pending');
      expect(rows[0].phone).toMatch(/^\+9715\d{8}$/);
    });
    test(`${L.flow} :: k :: the server refuses a submission without privacy consent`, async () => {
      const { consent: _c, ...noConsent } = L.valid() as Record<string, unknown>;
      void _c;
      expect((await trpc(api, L.create, noConsent, { ip: fakeIp() })).ok, 'accepted without consent').toBe(false);
      expect((await trpc(api, L.create, { ...noConsent, consent: false }, { ip: fakeIp() })).ok, 'accepted with consent=false').toBe(false);
    });
    test(`${L.flow} :: e :: submitting the same details twice gives a friendly message or is de-duplicated`, async () => {
      const input = L.valid();
      const ip = fakeIp();
      await trpc(api, L.create, input, { ip });
      const second = await trpc(api, L.create, input, { ip });
      const rows = await sql.unsafe(`select count(*)::int as n from ${L.table} where full_name = '${input.fullName}' and ${L.col} = '+971' || '${String(input.whatsappNumber).replace(/^0/, '')}'`);
      const dupCount = rows[0].n as number;
      // acceptable: second call rejected with a message, or only one new row exists per identical person+phone
      const friendly = !second.ok && !!second.message && !/internal|unexpected/i.test(second.message);
      expect(friendly || dupCount <= 1, `duplicate accepted: ${dupCount} identical rows, second call ok=${second.ok}`).toBe(true);
    });
    test(`${L.flow} :: f :: per-IP rate limit kicks in`, async () => {
      const ip = fakeIp();
      const codes: (string | undefined)[] = [];
      for (let i = 0; i < 9; i++) codes.push((await trpc(api, L.create, L.valid(), { ip })).code);
      expect(codes, 'no TOO_MANY_REQUESTS in 9 submissions from one IP').toContain('TOO_MANY_REQUESTS');
    });
    test(`${L.flow} :: g :: admin sees it, can change status, can delete`, async ({ browser }) => {
      const ctx = await loginContext(browser, admin);
      const created = await trpc(api, L.create, L.valid());
      const id = (created.data as { id: string }).id;
      const list = await trpc(ctx, L.list, undefined, { query: true });
      expect(list.ok, list.message).toBe(true);
      expect(JSON.stringify(list.data)).toContain(id);
      const upd = await trpc(ctx, L.setStatus, { id, status: 'completed' });
      expect(upd.ok, upd.message).toBe(true);
      const del = await trpc(ctx, L.del, { id });
      expect(del.ok, del.message).toBe(true);
      await ctx.close();
    });
    test(`${L.flow} :: h :: a non-admin member cannot list, update or delete (authz)`, async ({ browser }) => {
      const ctx = await loginContext(browser, member);
      const created = await trpc(api, L.create, L.valid());
      const id = (created.data as { id: string }).id;
      for (const [proc, input, q] of [[L.list, undefined, true], [L.setStatus, { id, status: 'completed' }, false], [L.del, { id }, false]] as [string, unknown, boolean][]) {
        const r = await trpc(ctx, proc, input, { query: q });
        expect(r.ok, `${proc} succeeded for non-admin`).toBe(false);
      }
      const anon = await trpc(api, L.list, undefined, { query: true });
      expect(anon.ok, 'anonymous admin list succeeded').toBe(false);
      await ctx.close();
    });
    test(`${L.flow} :: i :: logged-out visitor can use the public form (no login wall) and page loads`, async ({ page }) => {
      const path = L.flow === 'adm-group' ? '/adm-group-registration' : '/adm-llh-privilege-card';
      const res = await page.goto(BASE + path);
      expect(res?.status()).toBe(200);
      expect(page.url()).toContain(path);
    });
    test(`${L.flow} :: k :: no Emirates ID field and a consent checkbox linking /privacy`, async ({ page }) => {
      const path = L.flow === 'adm-group' ? '/adm-group-registration' : '/adm-llh-privilege-card';
      await page.goto(BASE + path, { waitUntil: 'networkidle' });
      expect(await emiratesIdFields(page), 'Emirates ID field still present').toEqual([]);
      const consent = await page.locator('input[type=checkbox]').count();
      const privacyLink = await page.locator('a[href="/privacy"]').count();
      expect(consent > 0 && privacyLink > 0, `consent checkbox=${consent}, /privacy link=${privacyLink}`).toBe(true);
    });
  });
}

test.describe('business-inquiry', () => {
  let biz: string;
  test.beforeAll(async () => {
    const [b] = await sql`insert into businesses (name, owner_id, status) values ('Audit Inquiry Biz', ${member.id}, 'published') returning id`;
    biz = b.id;
  });
  const good = () => ({ businessId: biz, name: 'Audit Visitor', email: 'visitor@example.com', phone: '0501234567', message: 'Hello, do you deliver?' });
  test('business-inquiry :: b :: empty payload rejected', async () => {
    expect((await trpc(api, 'inquiries.submitInquiry', {})).ok).toBe(false);
  });
  test('business-inquiry :: c :: bad email, huge message and script tags rejected or neutralised', async () => {
    expect((await trpc(api, 'inquiries.submitInquiry', { ...good(), email: 'not-an-email' })).ok, 'bad email accepted').toBe(false);
    expect((await trpc(api, 'inquiries.submitInquiry', { ...good(), message: BAD_INPUTS.long })).ok, 'long message accepted').toBe(false);
    const x = await trpc(api, 'inquiries.submitInquiry', { ...good(), message: BAD_INPUTS.script });
    if (x.ok) expect((await sql`select 1 from inquiries where message ilike '%<script%'`).length, 'script stored verbatim').toBe(0);
  });
  test('business-inquiry :: d :: valid submit stores the inquiry', async () => {
    const r = await trpc(api, 'inquiries.submitInquiry', good());
    expect(r.ok, r.message).toBe(true);
    expect((await sql`select 1 from inquiries where business_id = ${biz}`).length).toBeGreaterThan(0);
  });
  test('business-inquiry :: f :: rate limited per IP', async () => {
    const ip = fakeIp();
    const codes: (string | undefined)[] = [];
    for (let i = 0; i < 8; i++) codes.push((await trpc(api, 'inquiries.submitInquiry', good(), { ip })).code);
    expect(codes).toContain('TOO_MANY_REQUESTS');
  });
  test('business-inquiry :: j :: owner notification is queued via the (mock) email provider', async () => {
    const { appLog } = await import('./helpers');
    await new Promise((r) => setTimeout(r, 1500));
    expect(appLog(), 'no "[email] Would send" line for the owner').toMatch(/\[email\] Would send/);
  });
});

test.describe('emirates-id-removed', () => {
  let aCtx: import('@playwright/test').BrowserContext;
  test.beforeAll(async ({ browser }) => { const { loginContext } = await import('./helpers'); aCtx = await loginContext(browser, admin); });
  test.afterAll(async () => { await aCtx?.close(); });
  test('llh-card :: k :: new LLH registrations store no Emirates ID (column unused) and the admin list/CSV expose none', async () => {
    const input = { fullName: `Audit NoEID ${Math.random().toString(36).slice(2, 8)}`, whatsappNumber: `05013${Math.floor(10000 + Math.random() * 89999)}`, uaeLocation: 'Musaffah', keralaLocation: 'Kollam', consent: true };
    const r = await trpc(api, 'llhRegistrations.create', input);
    expect(r.ok, r.message).toBe(true);
    const [row] = await sql`select emirates_id_number from llh_registrations where id = ${(r.data as { id: string }).id}`;
    expect(row.emirates_id_number, 'Emirates ID column was written').toBeNull();
    // extra field must not be accepted into storage either
    const sneaky = await trpc(api, 'llhRegistrations.create', { ...input, whatsappNumber: `05014${Math.floor(10000 + Math.random() * 89999)}`, emiratesIdNumber: '784-1990-1234567-1' });
    if (sneaky.ok) {
      const [r2] = await sql`select emirates_id_number from llh_registrations where id = ${(sneaky.data as { id: string }).id}`;
      expect(r2.emirates_id_number).toBeNull();
    }
    const list = await trpc(aCtx, 'llhRegistrations.adminListAll', undefined, { query: true });
    expect(list.ok, list.message).toBe(true);
    expect(JSON.stringify(list.data)).not.toMatch(/emiratesId|emirates_id|784-\d{4}-\d{7}-\d/i);
  });
  test('llh-card :: a :: a visitor can complete all three steps and the row is stored', async ({ page }) => {
    const digits = `50${Math.floor(1000000 + Math.random() * 8999999)}`;
    await page.goto(BASE + '/adm-llh-privilege-card', { waitUntil: 'networkidle' });
    const form = page.locator('#register');
    for (const i of [0, 1, 2]) await form.locator(`#eligibility-${i}`).check();
    await form.locator('#fullName').fill('Audit Llh Visitor');
    await form.locator('#llh-consent').check();
    await form.getByRole('button', { name: 'Continue' }).click();
    await form.locator('#whatsapp').fill(digits);
    await form.getByRole('button', { name: 'Musaffah' }).click();
    await form.locator('#district').selectOption('Thrissur');
    await form.getByRole('button', { name: 'Continue' }).click();
    await form.getByRole('button', { name: 'Submit registration' }).click();
    await expect(form.getByRole('heading', { name: 'Registration received' })).toBeVisible();
    await expect(form.getByRole('link', { name: 'Join our WhatsApp group' })).toHaveAttribute('href', /^https:\/\/(wa\.me|chat\.whatsapp\.com|whatsapp\.com)\//);
    const rows = await sql`select full_name, uae_location, kerala_location, status from llh_registrations where whatsapp_number = ${'+971' + digits}`;
    expect([...rows]).toEqual([{ full_name: 'Audit Llh Visitor', uae_location: 'Musaffah', kerala_location: 'Thrissur', status: 'pending' }]);
  });
  test('llh-card :: e :: the same WhatsApp number cannot register twice (replaces the Emirates ID uniqueness)', async () => {
    const input = { fullName: 'Audit Dup Person', whatsappNumber: `05015${Math.floor(10000 + Math.random() * 89999)}`, uaeLocation: 'Musaffah', keralaLocation: 'Kollam', consent: true };
    expect((await trpc(api, 'llhRegistrations.create', input)).ok).toBe(true);
    const second = await trpc(api, 'llhRegistrations.create', input);
    expect(second.ok).toBe(false);
    expect(second.message ?? '').toMatch(/already registered/i);
  });
});
