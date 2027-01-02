import { test, expect, request, type BrowserContext } from '@playwright/test';
import { BASE, createUser, flushRateLimits, hasHorizontalOverflow, loginContext, sql, uniq, uniqMobile, type TestUser } from './helpers';
import { trpc } from './trpc';

// Nothing a member posts is public before an admin approves it. Plus the page faults found in the audit of 25 Dec 2026.
let boss: BrowserContext, member: BrowserContext, poster: TestUser, biz: string;
const TAG = uniq('Approve');
const job = () => ({ title: `${TAG} job`, company: 'Test Company', description: 'A job description that is long enough to pass.' });
const ad = () => ({ title: `${TAG} table`, category: 'for-sale', condition: 'used', price: 100, description: 'A classified text long enough.', uaeArea: 'Musaffah', contactPhone: uniqMobile(), consent: true });

test.beforeAll(async ({ browser }) => {
  await flushRateLimits();
  const api = await request.newContext({ baseURL: BASE });
  const admin = await createUser(api, 'apboss', 'admin');
  poster = await createUser(api, 'apposter');
  [boss, member] = [await loginContext(browser, admin), await loginContext(browser, poster)];
  expect((await trpc(member, 'members.registerSimple', { name: 'Post Person', mobile: uniqMobile(), uaeArea: 'Musaffah', homeCountry: 'India', homeState: 'Kerala', homePlace: 'Kollam', memberType: 'student', consent: true })).ok).toBe(true);
  biz = (await sql`insert into businesses (name, owner_id, status) values (${TAG + ' biz'}, ${poster.id}, 'published') returning id`)[0].id;
});
test.afterAll(async () => { await boss.close(); await member.close(); });

test('every kind of post waits, and approve or reject works from one page', async ({ page }) => {
  test.setTimeout(150_000);
  const start = new Date(Date.now() + 864e6).toISOString();
  const jobId = ((await trpc(member, 'jobs.create', job())).data as { id: string }).id;
  const adId = ((await trpc(member, 'classifieds.create', ad())).data as { id: string }).id;
  expect((await trpc(member, 'events.create', { title: `${TAG} event`, description: 'An event description long enough.', startDate: start, endDate: start })).ok).toBe(true);
  const qa = (await trpc(member, 'businesses.askQuestion', { businessId: biz, question: `${TAG} question?` })).data as { id: string };
  expect((await trpc(member, 'businesses.answerQuestion', { id: qa.id, answerText: 'Yes we do.' })).ok).toBe(true);
  await sql`insert into business_reviews (business_id, reviewer_id, rating, review_text, risk_score, moderation_status) values (${biz}, ${poster.id}, 5, ${TAG + ' review'}, 0, 'pending')`;

  // not public yet, but the poster can open it and is told that it waits
  for (const path of [`/jobs/${jobId}`, `/classifieds/${adId}`]) {
    expect((await page.goto(BASE + path))?.status(), path).toBe(404);
    const own = await member.newPage();
    await own.goto(BASE + path);
    await expect(own.getByText('An admin will check this', { exact: false })).toBeVisible();
    await own.close();
  }
  expect(JSON.stringify((await trpc(page.request, 'businesses.getQA', { businessId: biz }, { query: true })).data)).not.toContain(TAG);

  const admin = await boss.newPage();
  await admin.setViewportSize({ width: 390, height: 844 });
  await admin.goto(BASE + '/admin/approvals', { waitUntil: 'networkidle' });
  const mine = admin.getByTestId('approval').filter({ hasText: TAG });
  await expect(mine).toHaveCount(5);
  expect(await hasHorizontalOverflow(admin)).toBe(false);
  for (const name of ['event', 'question', 'review', 'table']) {
    await mine.filter({ hasText: `${TAG} ${name}` }).getByRole('button', { name: 'Approve' }).click();
    await expect(mine.filter({ hasText: `${TAG} ${name}` })).toHaveCount(0);
  }
  await mine.getByRole('button', { name: 'Reject' }).click();
  await mine.getByLabel(/Note to/).fill('Please add the salary.');
  await mine.getByRole('button', { name: 'Reject this post' }).click();
  await expect(mine).toHaveCount(0);

  expect((await page.goto(`${BASE}/classifieds/${adId}`))?.status()).toBe(200);
  expect((await page.goto(`${BASE}/jobs/${jobId}`))?.status()).toBe(404);
  expect(JSON.stringify((await trpc(page.request, 'businesses.getQA', { businessId: biz }, { query: true })).data)).toContain(TAG);
  const told = await sql`select n.title, n.content from notifications n join members m on m.id = n.member_id where m.user_id = ${poster.id}`;
  expect(told.some((n) => n.title.startsWith('Not approved') && n.content === 'Please add the salary.')).toBe(true);
  expect(told.some((n) => n.title.startsWith('Approved') && n.title.includes('table'))).toBe(true);

  // decided once is decided; a changed post waits again
  expect((await trpc(boss, 'approvals.decide', { kind: 'job', id: jobId, approve: true })).code).toBe('CONFLICT');
  expect((await trpc(member, 'classifieds.update', { id: adId, title: `${TAG} table again` })).ok).toBe(true);
  expect((await trpc(member, 'jobs.update', { id: jobId, title: `${TAG} job again` })).ok).toBe(true);
  expect((await page.goto(`${BASE}/classifieds/${adId}`))?.status()).toBe(404);
  await admin.reload();
  await expect(mine).toHaveCount(2);
  await admin.close();
});

test('only admins see or decide', async () => {
  const api = await request.newContext({ baseURL: BASE });
  for (const who of [api, member]) {
    expect(['UNAUTHORIZED', 'FORBIDDEN']).toContain((await trpc(who, 'approvals.list', undefined, { query: true })).code);
    expect(['UNAUTHORIZED', 'FORBIDDEN']).toContain((await trpc(who, 'approvals.decide', { kind: 'job', id: '00000000-0000-4000-8000-000000000000', approve: true })).code);
  }
});

test('member pages fit a phone, headings can be read, and dead features are gone', async ({ page }) => {
  test.setTimeout(120_000);
  const p = await member.newPage();
  await p.setViewportSize({ width: 360, height: 800 });
  for (const path of ['/dashboard', '/profile', '/dashboard/my-bookings', '/profile/references']) {
    await p.goto(BASE + path, { waitUntil: 'networkidle' });
    const wide = await p.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('[class*=overflow-x-auto],[class*=overflow-hidden]')).slice(0, 4).map((e) => e.tagName + '.' + e.getAttribute('class')?.slice(0, 80)));
    expect(await hasHorizontalOverflow(p), `${path} is too wide: ${wide.join(' | ')}`).toBe(false);
    const white = await p.evaluate(() => [...document.querySelectorAll('main h1, main h2, main h3')].filter((h) => getComputedStyle(h).color === 'rgb(255, 255, 255)').map((h) => h.textContent));
    expect(white, `${path} has white headings`).toEqual([]);
  }
  for (const path of ['/profile/career-path', '/profile/import']) {
    await p.goto(BASE + path);
    await expect(p).toHaveURL(BASE + '/profile');
  }
  await expect(p.getByText(/Anthropic|API key/)).toHaveCount(0);
  await p.close();
  await page.goto(BASE + '/events/new');
  await expect(page).toHaveURL(/\/login\?redirect=/);
  await page.goto(BASE + '/business-directory/search');
  await expect(page.getByRole('button', { name: 'AI Search' })).toHaveCount(0);
  const a = await boss.newPage();
  await a.goto(BASE + '/admin/community-registrations');
  await expect(a).toHaveURL(BASE + '/admin/adm-group-registrations');
  await a.close();
});
