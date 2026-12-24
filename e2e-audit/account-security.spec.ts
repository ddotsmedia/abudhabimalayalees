import { test, expect, request } from '@playwright/test';
import { BASE, CAPTCHA_OK, fakeIp, flushRateLimits, sql, uniq } from './helpers';
import { trpc } from './trpc';

const PASSWORD = 'Audit-Pass-12345!';
const client = (extra: Record<string, string> = {}) => request.newContext({ baseURL: BASE, extraHTTPHeaders: { origin: BASE, 'x-real-ip': fakeIp(), ...extra } });
async function join() {
  const c = await client({ 'x-captcha-response': CAPTCHA_OK });
  const email = uniq('acct') + '@example.com';
  const r = await c.post('/api/auth/sign-up/email', { data: { name: 'Account Security', email, password: PASSWORD } });
  expect(r.ok()).toBe(true);
  return { c, email, id: (await r.json()).user.id as string };
}
test.beforeEach(flushRateLimits);
test.afterAll(flushRateLimits);

test('guessing a password is stopped, and one right password clears the count', async () => {
  const { email } = await join();
  const c = await client();
  // A production build also slows sign-in to 3 tries per 10 seconds, counted by x-forwarded-for. A new one each time
  // keeps that out of the way, so this checks our own lock, which counts by x-real-ip.
  const login = async (password: string) => (await c.post('/api/auth/sign-in/email', { headers: { 'x-forwarded-for': fakeIp() }, data: { email, password } })).status();
  for (let i = 0; i < 9; i++) expect(await login('wrong-pass-1')).toBe(401);
  expect(await login(PASSWORD)).toBe(200);
  for (let i = 0; i < 10; i++) expect(await login('wrong-pass-1')).toBe(401);
  expect(await login('wrong-pass-1')).toBe(429);
  expect(await login(PASSWORD)).toBe(429);
  // The real owner, somewhere else, can still sign in.
  const owner = await client();
  expect((await owner.post('/api/auth/sign-in/email', { headers: { 'x-forwarded-for': fakeIp() }, data: { email, password: PASSWORD } })).status()).toBe(200);
});

test('a password reset signs out the other devices', async () => {
  const { c, email } = await join();
  const user = async () => (await (await c.get('/api/auth/get-session')).json())?.user ?? null;
  expect(await user()).not.toBeNull();
  await c.post('/api/auth/request-password-reset', { data: { email, redirectTo: '/reset-password' } });
  const [t] = await sql`select identifier from verification where identifier like 'reset-password:%' order by created_at desc limit 1`;
  const other = await client();
  expect((await other.post('/api/auth/reset-password', { data: { newPassword: 'Another-Pass-999!', token: String(t.identifier).split(':')[1] } })).status()).toBe(200);
  expect(await user()).toBeNull();
});

test('contact details stay hidden: unpublished businesses and sellers', async () => {
  const { c, id } = await join();
  const [b] = await sql`insert into businesses (name, category, status, email, phone, owner_id) values (${uniq('Draft')}, 'other', 'draft', 'draft@example.com', '+971500000000', ${id}) returning id`;
  const visitor = await client();
  const { c: member } = await join();
  for (const who of [visitor, member]) expect((await trpc(who, 'businesses.getContactInfo', { businessId: b.id }, { query: true })).ok).toBe(false);
  expect((await trpc(c, 'businesses.getContactInfo', { businessId: b.id }, { query: true })).ok).toBe(true);
  await sql`delete from businesses where id = ${b.id}`;
  const phones = async (who: typeof c) => ((await trpc(who, 'classifieds.getSellerListings', { sellerId: id }, { query: true })).data as { contactPhone: string | null }[]).map((r) => r.contactPhone);
  await sql`insert into classifieds (title, description, category, price, uae_area, contact_phone, poster_id, status, needs_review, condition, expires_at) values ('Phone test', 'A test listing for the phone check', 'for-sale', 10, 'Musaffah', '+971501112223', ${id}, 'active', false, 'used', now() + interval '7 days')`;
  expect(await phones(visitor)).toEqual([null]);
  expect(await phones(member)).toEqual(['+971501112223']);
  await sql`delete from classifieds where poster_id = ${id}`;
});

test('one visitor cannot fill the statistics tables', async () => {
  const c = await client();
  const name = 'ZZLIMIT';
  for (let i = 0; i < 130; i++) await c.post('/api/web-vitals', { data: { name, value: 1, id: '1' } });
  const [n] = await sql`select count(*)::int as n from web_vitals_log where name = ${name}`;
  await sql`delete from web_vitals_log where name = ${name}`;
  expect(n.n).toBe(120);
});
