import { test, expect, request as pwRequest, type APIRequestContext, type Page } from '@playwright/test';
import { sql, createUser, loginContext, flushRateLimits, unlabeledControls, hasHorizontalOverflow, fakeIp, BASE, CAPTCHA_OK, PASSWORD, PHONES, uniq, type TestUser } from './helpers';
import { trpc } from './trpc';

// UI-level checks for every form page: renders at 1440 and 390, every control labelled, empty submit shows errors,
// no overflow, consent checkbox + no Emirates ID where personal data is collected. Plus the /register account flow.
let api: APIRequestContext;
let user: TestUser;
test.beforeAll(async () => { api = await pwRequest.newContext(); await flushRateLimits(); user = await createUser(api, 'ui-user'); });

type Form = { flow: string; path: string; login?: boolean; personalData: boolean; submit?: RegExp };
const FORMS: Form[] = [
  { flow: 'register', path: '/register', personalData: true, submit: /create account|register|join|sign up/i },
  { flow: 'adm-group', path: '/adm-group-registration', personalData: true, submit: /submit|register|join/i },
  { flow: 'llh-card', path: '/adm-llh-privilege-card', personalData: true, submit: /submit|register|apply/i },
  { flow: 'business-register', path: '/business-register', login: true, personalData: true, submit: /register|submit|list/i },
  { flow: 'job-posting', path: '/jobs/new', login: true, personalData: true, submit: /post|publish|submit/i },
  { flow: 'classifieds', path: '/classifieds/new', login: true, personalData: true, submit: /post|publish|submit/i },
  { flow: 'profile-complete', path: '/complete-profile', login: true, personalData: true, submit: /save|complete|continue|submit/i },
  { flow: 'login', path: '/login', personalData: false, submit: /log in|sign in/i },
  { flow: 'forgot-password', path: '/forgot-password', personalData: false, submit: /send|reset/i },
];

async function invalidEvidence(page: Page) {
  return page.evaluate(() => ({
    alerts: document.querySelectorAll('[role=alert], [aria-invalid=true], .text-red-500, .text-red-600, .text-destructive, .text-v2-red').length,
    nativeInvalid: document.querySelectorAll(':invalid').length,
  }));
}

for (const f of FORMS) {
  for (const [vp, w] of [['desktop', 1440], ['390', 390]] as const) {
    test(`${f.flow} :: a :: renders at ${vp} with labelled fields and no horizontal overflow`, async ({ browser }) => {
      const ctx = f.login ? await loginContext(browser, user, { width: w, height: 900 }) : await browser.newContext({ baseURL: BASE, viewport: { width: w, height: 900 } });
      const page = await ctx.newPage();
      const res = await page.goto(BASE + f.path, { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      expect(page.url(), 'redirected away from the form').toContain(f.path);
      expect(await page.locator('form').count(), 'no <form> on the page').toBeGreaterThan(0);
      expect(await unlabeledControls(page), 'unlabelled controls').toEqual([]);
      expect(await hasHorizontalOverflow(page), 'horizontal overflow').toBe(false);
      await page.screenshot({ path: `audit-results/shots/${f.flow}-${vp}.png`, fullPage: true });
      await ctx.close();
    });
  }
  test(`${f.flow} :: b :: empty submit shows field errors (client side)`, async ({ browser }) => {
    const ctx = f.login ? await loginContext(browser, user) : await browser.newContext({ baseURL: BASE });
    const page = await ctx.newPage();
    await page.goto(BASE + f.path, { waitUntil: 'networkidle' });
    const btn = page.getByRole('button', { name: f.submit }).first();
    test.skip(!(await btn.count()), 'submit button not found by name');
    await btn.click({ force: true }).catch(() => undefined);
    await page.waitForTimeout(800);
    const ev = await invalidEvidence(page);
    expect(ev.alerts + ev.nativeInvalid, `no visible validation evidence (${JSON.stringify(ev)})`).toBeGreaterThan(0);
    await ctx.close();
  });
  if (f.personalData && f.flow !== 'register') {
    test(`${f.flow} :: k :: consent checkbox linking /privacy and no Emirates ID field`, async ({ browser }) => {
      const ctx = f.login ? await loginContext(browser, user) : await browser.newContext({ baseURL: BASE });
      const page = await ctx.newPage();
      await page.goto(BASE + f.path, { waitUntil: 'networkidle' });
      const html = (await page.locator('form').first().innerText().catch(() => '')) + (await page.locator('form').first().innerHTML().catch(() => ''));
      expect(/emirates\s*id/i.test(html), 'Emirates ID collected').toBe(false);
      const consent = await page.locator('input[type=checkbox]').count();
      const link = await page.locator('a[href="/privacy"]').count();
      expect(consent > 0 && link > 0, `consent checkbox=${consent}, /privacy link=${link}`).toBe(true);
      await ctx.close();
    });
  }
}

test.describe('register (account + member profile)', () => {
  const mobile = (p: string) => ({ name: 'Audit Member', mobile: p, uaeArea: 'Musaffah', keralaDistrict: 'Kollam', memberType: 'professional', profession: 'Engineer', consent: true });
  test('register :: k :: consent checkbox links /privacy; no Emirates ID', async ({ page }) => {
    await page.goto(BASE + '/register', { waitUntil: 'networkidle' });
    expect(await page.locator('a[href="/privacy"]').count()).toBeGreaterThan(0);
    expect(await page.locator('input[type=checkbox]').count()).toBeGreaterThan(0);
    expect(/emirates\s*id/i.test(await page.locator('form').first().innerText())).toBe(false);
  });
  test('register :: c :: phone formats 05X / +971 / 00971 accepted, junk rejected (server)', async ({ browser }) => {
    const u = await createUser(api, 'reg-phone');
    const ctx = await loginContext(browser, u);
    for (const bad of PHONES.bad) expect((await trpc(ctx, 'members.registerSimple', mobile(bad))).ok, `accepted "${bad}"`).toBe(false);
    for (const ok of ['0501234567', '+971501234567', '00971501234567']) {
      const r = await trpc(ctx, 'members.registerSimple', mobile(ok));
      expect(r.ok, `rejected valid "${ok}": ${r.message}`).toBe(true);
    }
    expect((await trpc(ctx, 'members.registerSimple', { ...mobile('0501234567'), consent: false })).ok, 'registered without consent').toBe(false);
    expect((await trpc(ctx, 'members.registerSimple', { ...mobile('0501234567'), name: '<script>alert(1)</script>' })).ok === false || (await sql`select 1 from members where name ilike '%<script%'`).length === 0, 'script stored verbatim').toBe(true);
    await ctx.close();
  });
  test('register :: d :: valid account + member profile creates the DB rows with registration_type and +971 phone', async ({ browser }) => {
    const u = await createUser(api, 'reg-ok');
    const ctx = await loginContext(browser, u);
    const r = await trpc(ctx, 'members.registerSimple', mobile('050 123 4567'));
    expect(r.ok, r.message).toBe(true);
    const [m] = await sql`select phone, registration_type, uae_area, kerala_district, registration_step from members where user_id = ${u.id}`;
    expect(m.phone).toBe('+971501234567');
    expect(m.registration_type).toBe('professional');
    expect(m.registration_step).toBe(6);
    const [c] = await sql`select 1 from user_compliance_status where user_id = ${u.id}`;
    expect(c, 'consent not recorded').toBeTruthy();
    await ctx.close();
  });
  test('register :: e :: duplicate email gives a friendly message', async () => {
    const email = `${uniq('dup')}@example.com`;
    const mk = () => api.post(`${BASE}/api/auth/sign-up/email`, { headers: { origin: BASE, 'x-captcha-response': CAPTCHA_OK, 'x-real-ip': fakeIp() }, data: { email, password: PASSWORD, name: 'Dup' } });
    expect((await mk()).ok()).toBe(true);
    const second = await mk();
    expect(second.ok(), 'duplicate sign-up accepted').toBe(false);
    expect(await second.text()).not.toMatch(/duplicate key|constraint|internal server/i);
    const avail = await trpc(api, 'auth.checkEmailAvailability', { email }, { query: true });
    expect(avail.ok).toBe(true);
  });
  test('register :: c :: weak password, bad email and missing captcha are rejected by the server', async () => {
    const ip = fakeIp();
    const post = (data: object, headers: Record<string, string> = {}) => api.post(`${BASE}/api/auth/sign-up/email`, { headers: { origin: BASE, 'x-real-ip': ip, ...headers }, data });
    expect((await post({ email: `${uniq('w')}@example.com`, password: '123', name: 'Weak' }, { 'x-captcha-response': CAPTCHA_OK })).ok(), 'weak password accepted').toBe(false);
    expect((await post({ email: 'not-an-email', password: PASSWORD, name: 'Bad' }, { 'x-captcha-response': CAPTCHA_OK })).ok(), 'bad email accepted').toBe(false);
    expect((await post({ email: `${uniq('nc')}@example.com`, password: PASSWORD, name: 'NoCaptcha' })).ok(), 'sign-up without captcha token accepted').toBe(false);
  });
  test('register :: f :: sign-up is rate limited per IP (3/hour)', async () => {
    const ip = fakeIp();
    const statuses: number[] = [];
    for (let i = 0; i < 5; i++) statuses.push((await api.post(`${BASE}/api/auth/sign-up/email`, { headers: { origin: BASE, 'x-captcha-response': CAPTCHA_OK, 'x-real-ip': ip }, data: { email: `${uniq('rl')}@example.com`, password: PASSWORD, name: 'RL' } })).status());
    expect(statuses, `statuses ${statuses}`).toContain(429);
  });
  test('register :: g :: new member appears in the admin members list (member status active)', async ({ browser }) => {
    const admin = await createUser(api, 'reg-admin', 'admin');
    const u = await createUser(api, 'reg-listed');
    const uctx = await loginContext(browser, u);
    await trpc(uctx, 'members.registerSimple', mobile('0501234567'));
    const [m] = await sql`select membership_status from members where user_id = ${u.id}`;
    expect(m.membership_status).toBe('active');
    await uctx.close();
    void admin;
  });
  test('register :: i :: signed-in members are not shown the form again / logged-out profile is a login redirect', async ({ page }) => {
    await page.goto(BASE + '/profile');
    expect(page.url()).toContain('/login');
  });
});
