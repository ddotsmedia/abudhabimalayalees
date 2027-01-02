import { test, expect, request as pwRequest, type APIRequestContext, type BrowserContext } from '@playwright/test';
import { sql, createUser, loginContext, flushRateLimits, fakeIp, BASE, uniq, type TestUser } from './helpers';
import { trpc } from './trpc';

// Security P2: no email-enumeration oracle, pwa.subscribe SSRF allowlist, admin REST routes write the audit log.
let api: APIRequestContext;
let admin: TestUser, member: TestUser;
let aCtx: BrowserContext, mCtx: BrowserContext;
test.beforeAll(async ({ browser }) => {
  api = await pwRequest.newContext();
  await flushRateLimits();
  admin = await createUser(api, 'sec-admin', 'admin');
  member = await createUser(api, 'sec-member');
  aCtx = await loginContext(browser, admin);
  mCtx = await loginContext(browser, member);
});
test.afterAll(async () => { await aCtx?.close(); await mCtx?.close(); });

test.describe('email-enumeration', () => {
  test('email-enumeration :: h :: there is no public "is this email registered" procedure', async () => {
    for (const proc of ['auth.checkEmailAvailability', 'businesses.checkEmailAvailability']) {
      const r = await trpc(api, proc, { email: member.email }, { query: true });
      expect(r.ok, `${proc} still answers`).toBe(false);
      expect(r.status, proc).toBe(404);
    }
  });
  test('email-enumeration :: h :: password reset answers identically for a registered and an unknown email', async () => {
    const ask = (email: string) => api.post(`${BASE}/api/auth/request-password-reset`, { headers: { origin: BASE, 'x-real-ip': fakeIp() }, data: { email, redirectTo: '/reset-password' } });
    const known = await ask(member.email);
    const unknown = await ask(`${uniq('nobody')}@example.com`);
    expect(unknown.status()).toBe(known.status());
    expect(await unknown.text()).toBe(await known.text());
  });
  test('email-enumeration :: e :: duplicate sign-up still gets a friendly, non-leaky error from the server', async () => {
    const r = await api.post(`${BASE}/api/auth/sign-up/email`, { headers: { origin: BASE, 'x-captcha-response': '10000000-aaaa-bbbb-cccc-000000000001', 'x-real-ip': fakeIp() }, data: { email: member.email, password: 'Audit-Pass-12345!', name: 'Dup' } });
    expect(r.ok()).toBe(false);
    expect(await r.text()).not.toMatch(/duplicate key|constraint|internal server/i);
  });
});

test.describe('pwa-subscribe', () => {
  const keys = { p256dhKey: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM', authKey: 'tBHItJI5svbpez7KI4CCXg' };
  const BAD = [
    'http://fcm.googleapis.com/fcm/send/x',
    'https://localhost/x',
    'https://127.0.0.1/x',
    'https://169.254.169.254/latest/meta-data/',
    'https://adm-db:5432/x',
    'https://fcm.googleapis.com.attacker.io/x',
    'https://user:pw@fcm.googleapis.com/x',
    'https://fcm.googleapis.com:8443/x',
    'file:///etc/passwd',
  ];
  test('pwa-subscribe :: h :: non-push-service endpoints (internal hosts, metadata, lookalikes, http) are rejected and never stored', async () => {
    for (const endpoint of BAD) {
      const r = await trpc(mCtx, 'pwa.subscribe', { endpoint, ...keys });
      expect(r.ok, `accepted ${endpoint}`).toBe(false);
    }
    const rows = await sql`select 1 from push_subscriptions where user_id = ${member.id}`;
    expect(rows.length).toBe(0);
  });
  test('pwa-subscribe :: d :: real push-service endpoints (FCM, Mozilla, Apple, WNS) are accepted', async () => {
    for (const endpoint of [`https://fcm.googleapis.com/fcm/send/${uniq('a')}`, `https://updates.push.services.mozilla.com/wpush/v2/${uniq('b')}`, `https://web.push.apple.com/${uniq('c')}`]) {
      const r = await trpc(mCtx, 'pwa.subscribe', { endpoint, ...keys });
      expect(r.ok, `${endpoint}: ${r.message}`).toBe(true);
    }
    expect((await sql`select 1 from push_subscriptions where user_id = ${member.id}`).length).toBe(3);
  });
  test('pwa-subscribe :: i :: anonymous callers cannot subscribe', async () => {
    const r = await trpc(api, 'pwa.subscribe', { endpoint: 'https://fcm.googleapis.com/fcm/send/anon', ...keys });
    expect(r.ok).toBe(false);
  });
});

test.describe('admin-rest-audit', () => {
  test('admin-rest-audit :: g :: REST business approve/reject writes an audit-log row (admin, action, entity, ip); non-admin is refused and logs nothing', async () => {
    const [b] = await sql`insert into businesses (name, owner_id, status, verification_status) values ('Audit REST Biz', ${member.id}, 'draft', 'pending') returning id`;
    const post = (ctx: BrowserContext, data: object) => ctx.request.post(`${BASE}/api/admin/business/approve`, { headers: { origin: BASE, 'x-real-ip': '203.0.113.7' }, data });

    expect((await post(mCtx, { businessId: b.id, action: 'approve' })).status()).toBe(403);
    expect((await sql`select 1 from admin_audit_logs where entity_id = ${b.id}`).length).toBe(0);

    const ok = await post(aCtx, { businessId: b.id, action: 'approve' });
    expect(ok.status(), await ok.text()).toBe(200);
    const [row] = await sql`select admin_id, action, entity_type, entity_id, ip_address, changes from admin_audit_logs where entity_id = ${b.id}`;
    expect(row.admin_id).toBe(admin.id);
    expect(row.action).toBe('businesses.restApprove');
    expect(row.entity_type).toBe('businesses');
    expect(row.ip_address).toBe('203.0.113.7');
    expect(JSON.stringify(row.changes)).toContain('approve');

    const rej = await post(aCtx, { businessId: b.id, action: 'reject', reason: 'duplicate listing' });
    expect(rej.status()).toBe(200);
    expect((await sql`select 1 from admin_audit_logs where entity_id = ${b.id}`).length).toBe(2);
    // a rejected request (validation failure) is not logged as a change
    const bad = await post(aCtx, { businessId: b.id, action: 'reject' });
    expect(bad.status()).toBe(400);
    expect((await sql`select 1 from admin_audit_logs where entity_id = ${b.id}`).length).toBe(2);
  });
});
