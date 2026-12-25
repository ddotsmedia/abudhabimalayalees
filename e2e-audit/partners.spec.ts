import { test, expect, request } from '@playwright/test';
import { BASE, createUser, fakeIp, flushRateLimits, hasHorizontalOverflow, loginContext, sql, uniq, uniqMobile } from './helpers';
import { trpc } from './trpc';

// Companies ask to give a discount; an admin calls and approves. Then the company is public, but its offer and contact details never are.
const NAME = uniq('Partner Cafe');
const PHONE = uniqMobile();
test.beforeEach(flushRateLimits);
test.afterAll(async () => { await sql`delete from partner_requests where company_name like ${NAME + '%'}`; await sql`delete from member_offers where business_name like ${NAME + '%'}`; });

test('a company sends the form, and only the company is public after approval', async ({ page, browser }) => {
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(BASE + '/partners', { waitUntil: 'networkidle' });
  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.getByRole('button', { name: 'Send request' }).click();
  await expect(page.locator('#partner-companyName')).toBeFocused();
  await expect(page.getByText('Please fill this in.').first()).toBeVisible();
  for (const [key, v] of [['companyName', NAME], ['businessType', 'Restaurant'], ['area', 'Musaffah'], ['contactPerson', 'Cafe Owner'], ['phone', PHONE], ['website', 'cafe.example.com'], ['offer', '11% off every lunch'], ['details', 'Not with other offers.']]) await page.locator(`#partner-${key}`).fill(v);
  await page.getByText('Privilege card holders', { exact: true }).click();
  await page.locator('#partner-consent').check();
  await page.getByRole('button', { name: 'Send request' }).click();
  await expect(page.getByRole('heading', { name: 'Thank you. We have your request.' })).toBeVisible();
  const [row] = await sql`select * from partner_requests where company_name = ${NAME}`;
  expect([row.status, row.program, row.phone, row.website]).toEqual(['pending', 'card', `+971${PHONE.slice(1)}`, 'https://cafe.example.com']);
  await page.goto(BASE + '/partners');
  await expect(page.getByText(NAME)).toHaveCount(0);

  const boss = await loginContext(browser, await createUser(await request.newContext({ baseURL: BASE }), 'partnerboss', 'admin'));
  const admin = await boss.newPage();
  await admin.setViewportSize({ width: 390, height: 844 });
  await admin.goto(BASE + '/admin/partners', { waitUntil: 'networkidle' });
  const card = admin.getByTestId('partner').filter({ hasText: NAME });
  await expect(card).toContainText('For privilege card holders');
  expect(await hasHorizontalOverflow(admin)).toBe(false);
  await card.getByRole('button', { name: 'Contacted' }).click();
  await expect(card).toHaveCount(0);
  await admin.getByRole('tab', { name: /^Contacted/ }).click();
  await card.getByRole('button', { name: 'Approve as partner' }).click();
  await admin.getByLabel('Offer', { exact: true }).fill('15% off all meals');
  await admin.getByRole('dialog').getByRole('button', { name: 'Approve as partner' }).click();
  await expect(card).toHaveCount(0);

  // An old link to the offers page opens the partners page.
  await page.goto(BASE + '/offers');
  await expect(page).toHaveURL(/\/partners$/);
  const company = page.getByTestId('company').filter({ hasText: NAME });
  await expect(company).toContainText('Restaurant');
  await expect(company).toContainText('Musaffah');
  await expect(company.getByRole('link')).toHaveAttribute('href', 'https://cafe.example.com');
  expect(await hasHorizontalOverflow(page)).toBe(false);
  for (const path of ['/partners', '/community', '/']) {
    const html = await (await page.request.get(BASE + path)).text();
    for (const secret of ['15% off all meals', '11% off every lunch', 'Not with other offers', row.phone, PHONE.slice(1), 'Cafe Owner']) expect(html, path).not.toContain(secret);
  }
  const all = await trpc(await request.newContext({ baseURL: BASE }), 'offers.companies', undefined, { query: true });
  expect(all.ok).toBe(true);
  expect(JSON.stringify(all)).not.toContain('15% off all meals');

  // stopping the partner takes it off the page
  admin.on('dialog', (d) => void d.accept());
  await admin.getByRole('tab', { name: /^Approved/ }).click();
  await card.getByRole('button', { name: 'Stop partner' }).click();
  await expect(card).toHaveCount(0);
  await page.reload();
  await expect(page.getByText(NAME)).toHaveCount(0);
  await boss.close();
});

test('wrong input is refused, a double send makes one request, and only admins can read requests', async ({ browser }) => {
  const api = await request.newContext({ baseURL: BASE });
  const good = { companyName: `${NAME} Two`, businessType: 'Shop', area: 'Al Ain', contactPerson: 'Some One', phone: uniqMobile(), program: 'both', offer: '5% off', consent: true };
  for (const bad of [{ phone: '12345' }, { companyName: '<script>x</script>' }, { website: 'javascript:alert(1)' }, { email: 'nope' }, { consent: false }, { program: 'all' }, { offer: 'x'.repeat(201) }]) {
    expect((await trpc(api, 'partners.request', { ...good, ...bad }, { ip: fakeIp() })).ok, JSON.stringify(bad)).toBe(false);
  }
  const both = await Promise.all([1, 2].map(() => trpc(api, 'partners.request', good, { ip: fakeIp() })));
  expect(both.every((r) => r.ok)).toBe(true);
  expect((await sql`select 1 from partner_requests where company_name = ${good.companyName}`).length).toBe(1);
  const ip = fakeIp();
  const codes = [];
  for (let i = 0; i < 7; i++) codes.push((await trpc(api, 'partners.request', good, { ip })).code);
  expect(codes).toContain('TOO_MANY_REQUESTS');

  const member = await loginContext(browser, await createUser(api, 'partnermember'));
  const id = '00000000-0000-4000-8000-000000000000';
  for (const who of [api, member]) {
    expect(['UNAUTHORIZED', 'FORBIDDEN']).toContain((await trpc(who, 'offers.adminList', undefined, { query: true })).code);
    for (const [proc, input, query] of [['adminList', { status: 'pending' }, true], ['adminMove', { id, to: 'rejected' }, false], ['adminApprove', { id, offer: 'abc' }, false], ['adminDelete', { id }, false]] as const) {
      expect(['UNAUTHORIZED', 'FORBIDDEN'], proc).toContain((await trpc(who, `partners.${proc}`, input, { query })).code);
    }
  }
  await member.close();
});
