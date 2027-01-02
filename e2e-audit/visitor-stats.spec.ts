import { test, expect, request } from '@playwright/test';
import { BASE, createUser, loginContext, sql, hasHorizontalOverflow } from './helpers';

const AGENT = 'Mozilla/5.0 (iPhone) AuditVisitor';
const total = async () => (await sql`select coalesce(sum(views), 0)::int as n from page_views`)[0].n as number;

test('visits are counted without private pages, bots or admins, and only admins see them', async ({ browser }) => {
  test.setTimeout(240_000);
  const api = await request.newContext({ baseURL: BASE });
  const [boss, member] = [await createUser(api, 'statsboss', 'admin'), await createUser(api, 'statsmember')];
  const send = (data: object, agent = AGENT) => api.post('/api/visit', { data, headers: { 'user-agent': agent } });

  const before = await total();
  await send({ path: '/jobs/0b0e4c2a-1111-2222-3333-444455556666', referrer: 'https://www.google.com/' });
  await send({ path: '/admin/members', referrer: '' });
  await send({ path: '/made-up-page', referrer: '' });
  await send({ path: '/jobs', referrer: '' }, 'Googlebot/2.1');
  expect(await total()).toBe(before + 1);
  expect((await sql`select 1 from page_views where path = '/jobs/:id' and source = 'google'`).length).toBeGreaterThan(0);

  const m = await loginContext(browser, member);
  const res = await (await m.newPage()).request.get(`${BASE}/api/trpc/adminAnalytics.getVisitors?input=${encodeURIComponent(JSON.stringify({ json: { days: 7 } }))}`);
  expect(res.status()).toBe(403);
  await m.close();

  const b = await loginContext(browser, boss, { width: 390, height: 800 });
  const admin = await b.newPage();
  const mid = await total();
  await admin.goto(`${BASE}/admin/analytics`, { waitUntil: 'networkidle' });
  await expect(admin.getByRole('heading', { name: 'Website visitors' })).toBeVisible();
  await expect(admin.getByTestId('stat-Page views')).not.toHaveText('–');
  expect(await total()).toBe(mid);
  expect(await hasHorizontalOverflow(admin)).toBe(false);
  await b.close();
});
