import { test, expect, request as pwRequest, type APIRequestContext, type BrowserContext } from '@playwright/test';
import { sql, createUser, loginContext, flushRateLimits, BASE, fakeIp, CAPTCHA_OK, type TestUser, uniqMobile } from './helpers';
import { trpc } from './trpc';

let api: APIRequestContext;
let admin: TestUser, owner: TestUser, other: TestUser;
let aCtx: BrowserContext, oCtx: BrowserContext, xCtx: BrowserContext;
test.beforeAll(async ({ browser }) => {
  api = await pwRequest.newContext();
  await flushRateLimits();
  admin = await createUser(api, 'bz-admin', 'admin');
  owner = await createUser(api, 'bz-owner');
  other = await createUser(api, 'bz-other');
  aCtx = await loginContext(browser, admin);
  oCtx = await loginContext(browser, owner);
  xCtx = await loginContext(browser, other);
});
test.afterAll(async () => { await aCtx?.close(); await oCtx?.close(); await xCtx?.close(); });

test.describe('business-registration', () => {
  test('business-registration :: d :: the live /business-register form submits and creates a draft + pending row for the owner', async () => {
    const page = await oCtx.newPage();
    await page.goto(BASE + '/business-register', { waitUntil: 'networkidle' });
    const name = 'Audit UI Biz ' + Date.now().toString(36);
    await page.getByLabel('Business name').fill(name);
    await page.getByLabel('Category').selectOption('restaurant');
    await page.getByLabel('Area', { exact: true }).selectOption('Musaffah');
    await page.getByLabel('Street address').fill('Shop 3, Street 12');
    await page.getByLabel('Business phone').fill('050 123 4567');
    await page.getByLabel('Business email (optional)').fill('biz@example.com');
    await page.getByRole('checkbox', { name: /Privacy Policy/ }).check();
    // hCaptcha (test sitekey): tick the checkbox in the widget iframe. If the widget script can't load in this
    // environment (no route to hcaptcha.com), the form correctly refuses to submit — fall back to the same
    // mutation the form calls, with the documented test token, so the server side is still verified.
    const widget = page.locator('iframe[src*="hcaptcha"]').first();
    const widgetUp = await widget.waitFor({ timeout: 15000 }).then(() => true, () => false);
    if (widgetUp) {
      await page.frameLocator('iframe[src*="hcaptcha"]').first().locator('#checkbox').click({ timeout: 15000 });
      await page.waitForTimeout(2500);
      await page.getByRole('button', { name: /submit for review/i }).click();
      await expect(page.getByText(/your business was submitted/i)).toBeVisible({ timeout: 20000 });
    } else {
      test.info().annotations.push({ type: 'captcha', description: 'hCaptcha widget did not load in CI; submitted via tRPC with the test token' });
      await page.getByRole('button', { name: /submit for review/i }).click();
      await expect(page.getByText(/complete the captcha/i), 'form must block submit without a captcha').toBeVisible();
      const r = await trpc(oCtx, 'businesses.registerBusiness', { name, category: 'restaurant', area: 'Musaffah', address: 'Shop 3, Street 12', phone: '+971501234567', email: 'biz@example.com', captchaToken: CAPTCHA_OK });
      expect(r.ok, r.message).toBe(true);
    }
    const [row] = await sql`select status, verification_status, phone, area from businesses where name = ${name}`;
    expect(row, 'no businesses row created').toBeTruthy();
    expect(row.status).toBe('draft');
    expect(row.verification_status).toBe('pending');
    expect(row.phone).toBe('+971501234567');
    await page.close();
  });
  test('business-registration :: c :: the form rejects empty and malformed input before submitting; server rejects bad phone/url', async () => {
    const page = await oCtx.newPage();
    await page.goto(BASE + '/business-register', { waitUntil: 'networkidle' });
    // The form keeps typed details on the device; start this check from an empty one.
    await page.evaluate(() => localStorage.removeItem('adm-business-draft'));
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /submit for review/i }).click();
    await expect(page.getByRole('alert').first()).toBeVisible();
    expect(await page.locator('[role=alert]').count(), 'expected several field errors').toBeGreaterThan(3);
    await page.close();
    const base = { name: 'Audit Bad Biz', category: 'restaurant', area: 'Musaffah', address: 'Shop 1', captchaToken: CAPTCHA_OK };
    expect((await trpc(oCtx, 'businesses.registerBusiness', { ...base, phone: '12345' })).ok, 'bad phone accepted').toBe(false);
    expect((await trpc(oCtx, 'businesses.registerBusiness', { ...base, phone: '+971501234567', email: 'nope' })).ok, 'bad email accepted').toBe(false);
  });
  test('business-registration :: g :: admin sees the pending business, publish/unpublish (single + bulk, incl. imported drafts) change the public directory', async ({ page }) => {
    const [b1] = await sql`insert into businesses (name, owner_id, status, verification_status, area, category) values ('Audit Bulk One', ${owner.id}, 'draft', 'pending', 'Musaffah', 'restaurant') returning id`;
    const [b2] = await sql`insert into businesses (name, owner_id, status, verification_status, area, category) values ('Audit Bulk Two (imported)', null, 'draft', 'unverified', 'Musaffah', 'restaurant') returning id`;
    const pending = await trpc(aCtx, 'businesses.adminList', { page: 1, verification: 'pending' }, { query: true });
    expect(pending.ok, pending.message).toBe(true);
    expect(JSON.stringify(pending.data)).toContain(b1.id);
    const drafts = await trpc(aCtx, 'businesses.adminList', { page: 1, status: 'draft' }, { query: true });
    expect(JSON.stringify(drafts.data)).toContain(b2.id);
    expect((await page.goto(`${BASE}/business-directory/${b1.id}`))?.status()).toBe(404);
    const pub = await trpc(aCtx, 'businesses.adminSetPublished', { ids: [b1.id, b2.id], published: true });
    expect(pub.ok, pub.message).toBe(true);
    expect((pub.data as { updated: number }).updated).toBe(2);
    expect((await page.goto(`${BASE}/business-directory/${b1.id}`))?.status()).toBe(200);
    expect((await page.goto(`${BASE}/business-directory/${b2.id}`))?.status()).toBe(200);
    expect((await trpc(aCtx, 'businesses.adminSetPublished', { ids: [b1.id], published: false })).ok).toBe(true);
    expect((await page.goto(`${BASE}/business-directory/${b1.id}`))?.status()).toBe(404);
    // non-admin cannot publish
    expect((await trpc(xCtx, 'businesses.adminSetPublished', { ids: [b1.id], published: true })).ok, 'non-admin published').toBe(false);
  });
  test('business-registration :: g :: tRPC admin.verifyBusiness approve publishes, reject keeps it hidden', async ({ page }) => {
    const [a] = await sql`insert into businesses (name, owner_id, status, verification_status) values ('Audit Verify Approve', ${owner.id}, 'draft', 'pending') returning id`;
    const [r] = await sql`insert into businesses (name, owner_id, status, verification_status) values ('Audit Verify Reject', ${owner.id}, 'draft', 'pending') returning id`;
    expect((await trpc(aCtx, 'admin.verifyBusiness', { businessId: a.id, approved: true })).ok).toBe(true);
    expect((await trpc(aCtx, 'admin.verifyBusiness', { businessId: r.id, approved: false, notes: 'no' })).ok).toBe(true);
    expect((await page.goto(`${BASE}/business-directory/${a.id}`))?.status()).toBe(200);
    expect((await page.goto(`${BASE}/business-directory/${r.id}`))?.status()).toBe(404);
  });
  test('business-registration :: i :: logged-out visitor is redirected to login', async ({ page }) => {
    await page.goto(BASE + '/business-register');
    expect(page.url()).toContain('/login');
  });
  test('business-registration :: g :: admin approve actually publishes the business on the public directory', async ({ page }) => {
    const [b] = await sql`insert into businesses (name, owner_id, status, verification_status) values ('Audit Approve Biz', ${owner.id}, 'draft', 'pending') returning id`;
    const res = await aCtx.request.post(`${BASE}/api/admin/business/approve`, { headers: { origin: BASE }, data: { businessId: b.id, action: 'approve' } });
    expect(res.ok(), `approve route failed: ${res.status()}`).toBe(true);
    const [row] = await sql`select status, verification_status from businesses where id = ${b.id}`;
    expect(row.verification_status).toBe('verified');
    expect(row.status, 'approved business is still draft — it never appears publicly').toBe('published');
    expect((await page.goto(`${BASE}/business-directory/${b.id}`))?.status()).toBe(200);
  });
  test('business-registration :: g :: admin reject keeps the business off the public pages', async ({ page }) => {
    const [b] = await sql`insert into businesses (name, owner_id, status, verification_status) values ('Audit Reject Biz', ${owner.id}, 'draft', 'pending') returning id`;
    const res = await aCtx.request.post(`${BASE}/api/admin/business/approve`, { headers: { origin: BASE }, data: { businessId: b.id, action: 'reject', reason: 'Audit rejection' } });
    expect(res.ok()).toBe(true);
    expect((await page.goto(`${BASE}/business-directory/${b.id}`))?.status()).toBe(404);
  });
  test('business-registration :: h :: a non-admin cannot call the approve route; a non-owner cannot edit another business', async () => {
    const [b] = await sql`insert into businesses (name, owner_id, status) values ('Audit Owned Biz', ${owner.id}, 'published') returning id`;
    const r = await xCtx.request.post(`${BASE}/api/admin/business/approve`, { headers: { origin: BASE }, data: { businessId: b.id, action: 'approve' } });
    expect(r.ok(), 'non-admin could approve').toBe(false);
    const anon = await api.post(`${BASE}/api/admin/business/approve`, { headers: { origin: BASE }, data: { businessId: b.id, action: 'approve' } });
    expect(anon.ok(), 'anonymous could approve').toBe(false);
    expect((await trpc(xCtx, 'businesses.updateMyBusiness', { id: b.id, name: 'Hijacked' })).ok, 'non-owner updated the business').toBe(false);
    expect((await trpc(xCtx, 'businesses.uploadLogo', { businessId: b.id, filename: 'a.png', contentType: 'image/png', dataBase64: 'AAAA' })).ok, 'non-owner uploaded a logo').toBe(false);
  });
  test('business-registration :: g :: admin-imported businesses can be published from a mounted admin screen', async ({ page }) => {
    // /admin/import writes drafts; the publish control must exist somewhere in the mounted admin UI.
    await page.context().addCookies((await aCtx.cookies()).map((c) => ({ ...c })));
    await page.goto(BASE + '/admin/businesses', { waitUntil: 'networkidle' });
    await expect(page.getByRole('button', { name: /^(Un)?publish$/i }).first(), 'no Publish/Unpublish button on /admin/businesses').toBeVisible({ timeout: 15000 });
  });
});

test.describe('wishlist', () => {
  test('wishlist :: d :: add, list, is, remove, idempotent add, per-user isolation, only published', async () => {
    const [b] = await sql`insert into businesses (name, owner_id, status) values ('Audit Wish Biz', ${owner.id}, 'published') returning id`;
    const [draft] = await sql`insert into businesses (name, owner_id, status) values ('Audit Wish Draft', ${owner.id}, 'draft') returning id`;
    const add = await trpc(xCtx, 'wishlist.add', { id: b.id });
    expect(add.ok, `wishlist.add failed: ${add.status} ${add.message ?? ''}`).toBe(true);
    expect((await trpc(xCtx, 'wishlist.add', { id: b.id })).ok, 'second add must be a no-op, not an error').toBe(true);
    expect((await trpc(xCtx, 'wishlist.add', { id: draft.id })).ok, 'unpublished business must not be saveable').toBe(false);
    const rows = await sql`select 1 from wishlists where business_id = ${b.id}`;
    expect(rows.length).toBe(1);
    const all = await trpc(xCtx, 'wishlist.all', undefined, { query: true });
    expect(all.ok, `wishlist.all failed: ${all.message ?? ''}`).toBe(true);
    expect(JSON.stringify(all.data)).toContain('Audit Wish Biz');
    expect(JSON.stringify((await trpc(xCtx, 'wishlist.is', { id: b.id }, { query: true })).data)).toContain('true');
    // another user sees none of it
    const other = await trpc(oCtx, 'wishlist.all', undefined, { query: true });
    expect(JSON.stringify(other.data)).not.toContain('Audit Wish Biz');
    expect(JSON.stringify((await trpc(oCtx, 'wishlist.is', { id: b.id }, { query: true })).data)).toContain('false');
    // another user's remove cannot delete my row
    await trpc(oCtx, 'wishlist.remove', { id: b.id });
    expect((await sql`select 1 from wishlists where business_id = ${b.id}`).length).toBe(1);
    expect((await trpc(xCtx, 'wishlist.remove', { id: b.id })).ok).toBe(true);
    expect((await sql`select 1 from wishlists where business_id = ${b.id}`).length).toBe(0);
    const empty = await trpc(xCtx, 'wishlist.all', undefined, { query: true });
    expect(JSON.stringify(empty.data)).not.toContain('Audit Wish Biz');
  });
  test('wishlist :: a :: /dashboard/wishlist page renders for a member without an error page', async ({ page }) => {
    await page.context().addCookies(await xCtx.cookies());
    const res = await page.goto(BASE + '/dashboard/wishlist', { waitUntil: 'networkidle' });
    expect(res?.status()).toBe(200);
    expect(await page.getByText(/something went wrong|couldn.t load|application error/i).count(), 'error boundary shown').toBe(0);
  });
  test('wishlist :: i :: logged-out visitor is redirected to login', async ({ page }) => {
    await page.goto(BASE + '/dashboard/wishlist');
    expect(page.url()).toContain('/login');
  });
});

test.describe('member-profile-edit', () => {
  test('member-profile-edit :: c :: phone/whatsapp on profile save are validated like registration (UAE format)', async () => {
    const r = await trpc(xCtx, 'members.updateOwnProfile', { name: 'Audit Edit', phone: 'abcdefghijkl', whatsapp: '123' });
    expect(r.ok, 'free-text phone accepted by updateOwnProfile').toBe(false);
  });
  test('member-profile-edit :: h :: editing never targets another user (no id input; writes only own row)', async () => {
    await trpc(oCtx, 'members.registerSimple', { name: 'Owner One', mobile: uniqMobile(), uaeArea: 'Musaffah', homeCountry: 'India', homeState: 'Kerala', homePlace: 'Kollam', memberType: 'student', consent: true });
    await trpc(xCtx, 'members.registerSimple', { name: 'Other Two', mobile: uniqMobile(), uaeArea: 'Musaffah', homeCountry: 'India', homeState: 'Kerala', homePlace: 'Kollam', memberType: 'student', consent: true });
    await trpc(xCtx, 'members.updateOwnProfile', { name: 'Other Two Edited' });
    const [o] = await sql`select name from members where user_id = ${owner.id}`;
    expect(o.name).toBe('Owner One');
  });
});

test.describe('contact-and-advertise', () => {
  // The page offers a phone number, and an email address once one is saved in Admin, Settings. Neither may be a broken link.
  test('contact :: a :: /contact offers a working phone number and no broken email link', async ({ page }) => {
    await page.goto(BASE + '/contact');
    const main = page.locator('main');
    await expect(main.locator('a[href^="tel:+971"]').first()).toBeVisible();
    for (const href of await main.locator('a[href^="mailto:"]').evaluateAll((a) => a.map((x) => x.getAttribute('href')))) expect(href).toMatch(/^mailto:[^@\s]+@[^@\s]+\.[a-z]+$/i);
  });
  // Emails are not being sent yet, so the home page must not ask visitors for an address it cannot use.
  test('newsletter :: a :: the home page has no subscribe form while no newsletter is sent', async ({ page }) => {
    await page.goto(BASE + '/');
    await expect(page.locator('form input[type=email]')).toHaveCount(0);
  });
});

test.describe('healthcare', () => {
  test('healthcare :: i :: doctor and facility profile routes exist (links from /healthcare must not 404)', async ({ page }) => {
    const [s] = await sql`insert into specialties (slug, name) values (${'audit-' + Date.now()}, 'Audit') returning id`;
    const slug = `audit-doc-${Date.now()}`;
    await sql`insert into doctors (slug, name, specialty_id, status, verified_at) values (${slug}, 'Audit Doc', ${s.id}, 'published', now())`;
    const res = await page.goto(`${BASE}/healthcare/doctors/${slug}`);
    expect(res?.status(), 'doctor profile route is a 404').toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: 'Dr. Audit Doc' })).toBeVisible();
    const [f] = await sql`insert into healthcare_facilities (slug, type, name, area, phone, status) values (${slug + '-c'}, 'clinic', 'Audit Clinic', 'Musaffah', '+971500000000', 'published') returning id`;
    await sql`insert into doctor_facilities (doctor_id, facility_id) select id, ${f.id} from doctors where slug = ${slug}`;
    expect((await page.goto(`${BASE}/healthcare/clinic/${slug}-c`))?.status()).toBe(200);
    await expect(page.locator('main a[href^="tel:"]')).toBeVisible();
    await expect(page.locator('#doctors').getByRole('link', { name: /Audit Doc/ })).toBeVisible();
    expect((await page.goto(`${BASE}/healthcare/hospital/${slug}-c`))?.status(), 'wrong kind').toBe(404);
  });
  test('healthcare :: d :: the directory lists a seeded published doctor (v2)', async ({ page }) => {
    const logs: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error') logs.push(m.text().slice(0, 200)); });
    page.on('pageerror', (e) => logs.push('pageerror ' + e.message.slice(0, 200)));
    await page.goto(`${BASE}/healthcare?f=1`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await expect(page.getByText('Audit Doc').first(), `page did not show the doctor; console: ${logs.join(' | ')}`).toBeVisible({ timeout: 15000 });
  });
});

test.describe('auth-flows', () => {
  test('login :: d :: valid credentials sign in; wrong password gives a friendly error', async () => {
    const good = await api.post(`${BASE}/api/auth/sign-in/email`, { headers: { origin: BASE, 'x-real-ip': fakeIp() }, data: { email: owner.email, password: owner.password } });
    expect(good.ok()).toBe(true);
    const bad = await api.post(`${BASE}/api/auth/sign-in/email`, { headers: { origin: BASE, 'x-real-ip': fakeIp() }, data: { email: owner.email, password: 'wrong-password-1' } });
    expect(bad.ok()).toBe(false);
    expect(await bad.text()).not.toMatch(/internal server|stack|at Object/i);
  });
  test('forgot-password :: j :: reset request queues an email through the mock provider', async () => {
    const { appLog } = await import('./helpers');
    const r = await api.post(`${BASE}/api/auth/request-password-reset`, { headers: { origin: BASE, 'x-real-ip': fakeIp() }, data: { email: owner.email, redirectTo: '/reset-password' } });
    expect(r.ok(), `request-password-reset ${r.status()}`).toBe(true);
    await new Promise((x) => setTimeout(x, 1500));
    expect(appLog()).toMatch(/Would send|reset/i);
  });
});

test('business registration keeps typed details and shows the extra fields', async ({ browser }) => {
  const api = await pwRequest.newContext();
  const user = await createUser(api, 'bz-extra');
  const ctx = await loginContext(browser, user);
  const page = await ctx.newPage();
  await page.goto(BASE + '/business-register', { waitUntil: 'networkidle' });
  await page.getByLabel('Business name').fill('Draft Keep Test');
  await expect(page.getByLabel('Second phone (optional)')).toBeVisible();
  await expect(page.getByLabel('Logo (optional)')).toBeVisible();
  await page.getByRole('checkbox', { name: /same number/ }).check();
  await expect(page.getByLabel('WhatsApp number')).toHaveCount(0);
  await page.reload({ waitUntil: 'networkidle' });
  await expect(page.getByLabel('Business name')).toHaveValue('Draft Keep Test');
  await ctx.close();
});

test('a business with a WhatsApp number is contacted on WhatsApp, without a message form', async ({ page }) => {
  const [b] = await sql`insert into businesses (name, status, verification_status, area, category, whatsapp) values ('Audit WhatsApp Direct', 'published', 'verified', 'Musaffah', 'typing', '+971504443322') returning id`;
  await page.goto(`${BASE}/business-directory/${b.id}`);
  await expect(page.getByRole('main').getByRole('link', { name: 'WhatsApp', exact: true })).toHaveAttribute('href', /wa\.me\/971504443322/);
  await expect(page.getByRole('button', { name: 'Contact Supplier' })).toHaveCount(0);
  await sql`delete from businesses where id = ${b.id}`;
});
