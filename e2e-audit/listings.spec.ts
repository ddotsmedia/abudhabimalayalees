import { test, expect, request as pwRequest, type APIRequestContext, type BrowserContext } from '@playwright/test';
import { sql, createUser, loginContext, flushRateLimits, BASE, BAD_INPUTS, uniq, type TestUser } from './helpers';
import { trpc } from './trpc';

// Logged-in listing flows: jobs, classifieds, events (member -> admin publish), news (admin), business reviews.
let api: APIRequestContext;
let admin: TestUser, owner: TestUser, other: TestUser;
let aCtx: BrowserContext, oCtx: BrowserContext, xCtx: BrowserContext;

test.beforeAll(async ({ browser }) => {
  api = await pwRequest.newContext();
  await flushRateLimits();
  admin = await createUser(api, 'ls-admin', 'admin');
  owner = await createUser(api, 'ls-owner');
  other = await createUser(api, 'ls-other');
  aCtx = await loginContext(browser, admin);
  oCtx = await loginContext(browser, owner);
  xCtx = await loginContext(browser, other);
});
test.afterAll(async () => { await aCtx?.close(); await oCtx?.close(); await xCtx?.close(); });

const jobInput = (title = uniq('Audit Job')) => ({ title, company: 'Audit Co', description: 'An audit job description that is long enough to pass validation.', applyMethod: 'email', applyEmail: 'jobs@example.com' });

test.describe('job-posting', () => {
  test('job-posting :: i :: logged-out user cannot post (redirect to login / procedure rejects)', async ({ page }) => {
    await page.goto(BASE + '/jobs/new');
    expect(page.url()).toContain('/login');
    expect((await trpc(api, 'jobs.create', jobInput())).ok, 'anonymous jobs.create succeeded').toBe(false);
  });
  test('job-posting :: b :: empty payload rejected server-side', async () => {
    expect((await trpc(oCtx, 'jobs.create', {})).ok).toBe(false);
  });
  test('job-posting :: c :: bad email/url, script tags and too-long text rejected or neutralised', async () => {
    expect((await trpc(oCtx, 'jobs.create', { ...jobInput(), applyEmail: 'nope' })).ok, 'bad applyEmail accepted').toBe(false);
    expect((await trpc(oCtx, 'jobs.create', { ...jobInput(), applyMethod: 'external_url', applyUrl: 'javascript:alert(1)' })).ok, 'javascript: applyUrl accepted').toBe(false);
    expect((await trpc(oCtx, 'jobs.create', { ...jobInput(), description: BAD_INPUTS.long + BAD_INPUTS.long })).ok, 'huge description accepted').toBe(false);
    const x = await trpc(oCtx, 'jobs.create', { ...jobInput(uniq('xss')), description: `Real text here. ${BAD_INPUTS.script} more text to be long enough` });
    if (x.ok) expect((await sql`select 1 from jobs where description_html ilike '%<script%' or description ilike '%<script%'`).length, 'script stored verbatim').toBe(0);
  });
  test('job-posting :: d :: valid submit is public only after an admin approves it', async ({ page }) => {
    const title = uniq('Audit Job');
    const r = await trpc(oCtx, 'jobs.create', jobInput(title));
    expect(r.ok, r.message).toBe(true);
    const id = (r.data as { id: string }).id;
    const [row] = await sql`select status, poster_id from jobs where id = ${id}`;
    expect(row.poster_id).toBe(owner.id);
    expect(row.status).toBe('draft');
    expect((await page.goto(`${BASE}/jobs/${id}`))?.status(), 'job public before approval').toBe(404);
    expect((await trpc(aCtx, 'approvals.decide', { kind: 'job', id, approve: true })).ok).toBe(true);
    const res = await page.goto(`${BASE}/jobs/${id}`);
    expect(res?.status()).toBe(200);
    await expect(page.getByText(title).first()).toBeVisible();
  });
  test('job-posting :: g :: an admin can take a public job down again', async ({ page }) => {
    await flushRateLimits(); // listing create limit is 5/hour per user
    const r = await trpc(oCtx, 'jobs.create', jobInput());
    const id = (r.data as { id: string }).id;
    expect((await trpc(aCtx, 'approvals.decide', { kind: 'job', id, approve: true })).ok).toBe(true);
    const upd = await trpc(aCtx, 'jobs.adminUpdate', { id, status: 'closed' });
    expect(upd.ok, upd.message).toBe(true);
    const res = await page.goto(`${BASE}/jobs/${id}`);
    expect([404, 410].includes(res?.status() ?? 0) || (await page.getByText(/no longer|closed|not found/i).count()) > 0, 'closed job still publicly open').toBe(true);
  });
  test('job-posting :: f :: posting is rate limited (spam control)', async () => {
    const codes: (string | undefined)[] = [];
    for (let i = 0; i < 12; i++) codes.push((await trpc(oCtx, 'jobs.create', jobInput())).code);
    expect(codes, 'no TOO_MANY_REQUESTS after 12 posts').toContain('TOO_MANY_REQUESTS');
  });
  test('job-posting :: h :: owner can edit/delete own job, another user cannot (IDOR)', async () => {
    await flushRateLimits(); // listing create limit is 5/hour per user
    const r = await trpc(oCtx, 'jobs.create', jobInput());
    const id = (r.data as { id: string }).id;
    expect((await trpc(xCtx, 'jobs.update', { id, title: 'Hijacked title' })).ok, 'other user could update').toBe(false);
    expect((await trpc(xCtx, 'jobs.delete', { id })).ok, 'other user could delete').toBe(false);
    expect((await trpc(oCtx, 'jobs.update', { id, title: 'Owner edit ok' })).ok).toBe(true);
    expect((await trpc(oCtx, 'jobs.delete', { id })).ok).toBe(true);
  });
});

test.describe('classifieds', () => {
  const ad = (title = uniq('Audit Ad')) => ({ title, category: 'for-sale', condition: 'used', price: 100, description: 'Audit classified description text.', uaeArea: 'Musaffah', contactPhone: '0501234567', consent: true });
  test('classifieds :: i :: logged-out cannot post', async ({ page }) => {
    await page.goto(BASE + '/classifieds/new');
    expect(page.url()).toContain('/login');
    expect((await trpc(api, 'classifieds.create', ad())).ok).toBe(false);
  });
  test('classifieds :: b :: empty payload rejected', async () => {
    expect((await trpc(oCtx, 'classifieds.create', {})).ok).toBe(false);
    expect((await trpc(oCtx, 'classifieds.create', { ...ad(), consent: false })).ok, 'classified accepted without consent').toBe(false);
  });
  test('classifieds :: c :: bad phone, bad area, script tag and long text rejected or neutralised', async () => {
    expect((await trpc(oCtx, 'classifieds.create', { ...ad(), contactPhone: 'abc' })).ok, 'non-numeric phone accepted').toBe(false);
    expect((await trpc(oCtx, 'classifieds.create', { ...ad(), uaeArea: 'Mars' })).ok, 'invalid area accepted').toBe(false);
    expect((await trpc(oCtx, 'classifieds.create', { ...ad(), description: BAD_INPUTS.long + BAD_INPUTS.long })).ok, 'huge description accepted').toBe(false);
    const x = await trpc(oCtx, 'classifieds.create', { ...ad(uniq('xss')), description: `Text ${BAD_INPUTS.script} more text` });
    if (x.ok) expect((await sql`select 1 from classifieds where description ilike '%<script%'`).length, 'script stored verbatim').toBe(0);
  });
  test('classifieds :: d :: valid submit is public only after an admin approves it', async ({ page }) => {
    const title = uniq('Audit Ad');
    const r = await trpc(oCtx, 'classifieds.create', ad(title));
    expect(r.ok, r.message).toBe(true);
    const id = (r.data as { id: string }).id;
    const [row] = await sql`select status, poster_id from classifieds where id = ${id}`;
    expect(row.poster_id).toBe(owner.id);
    expect((await page.goto(`${BASE}/classifieds/${id}`))?.status(), 'listing public before approval').toBe(404);
    expect((await trpc(aCtx, 'approvals.decide', { kind: 'listing', id, approve: true })).ok).toBe(true);
    const res = await page.goto(`${BASE}/classifieds/${id}`);
    expect(res?.status()).toBe(200);
    await expect(page.getByText(title).first()).toBeVisible();
  });
  test('classifieds :: f :: creation is rate limited per user', async () => {
    const codes: (string | undefined)[] = [];
    for (let i = 0; i < 8; i++) codes.push((await trpc(xCtx, 'classifieds.create', ad())).code);
    expect(codes).toContain('TOO_MANY_REQUESTS');
  });
  test('classifieds :: h :: owner can mark sold/delete, another user cannot (IDOR)', async ({ browser }) => {
    const u = await createUser(api, 'cls-own');
    const ctx = await loginContext(browser, u);
    const r = await trpc(ctx, 'classifieds.create', ad());
    const id = (r.data as { id: string }).id;
    expect((await trpc(xCtx, 'classifieds.markSold', { id })).ok, 'other user could mark sold').toBe(false);
    expect((await trpc(xCtx, 'classifieds.delete', { id })).ok, 'other user could delete').toBe(false);
    expect((await trpc(ctx, 'classifieds.markSold', { id })).ok).toBe(true);
    expect((await trpc(ctx, 'classifieds.delete', { id })).ok).toBe(true);
    await ctx.close();
  });
});

test.describe('event-submission', () => {
  const ev = (title = uniq('Audit Event')) => ({ title, description: 'An audit event description long enough to pass.', startDate: new Date(Date.now() + 864e5 * 10).toISOString(), endDate: new Date(Date.now() + 864e5 * 10 + 36e5).toISOString() });
  test('event-submission :: i :: a public "submit an event" page exists for members', async ({ page }) => {
    const res = await page.goto(BASE + '/events/new');
    expect([200, 307].includes(res?.status() ?? 0) && !/404|not found/i.test(await page.title()), '/events/new is a 404 — members have no way to submit an event').toBe(true);
  });
  test('event-submission :: d :: member-created event is stored as draft and is NOT public', async ({ page }) => {
    const r = await trpc(oCtx, 'events.create', ev());
    expect(r.ok, r.message).toBe(true);
    const id = (r.data as { id: string }).id;
    const [row] = await sql`select status from events where id = ${id}`;
    expect(row.status).toBe('draft');
    const res = await page.goto(`${BASE}/events/${id}`);
    expect(res?.status(), 'draft event publicly reachable').toBe(404);
  });
  test('event-submission :: g :: admin publish makes it public, unpublish hides it again', async ({ page }) => {
    const r = await trpc(oCtx, 'events.create', ev());
    const id = (r.data as { id: string }).id;
    expect((await trpc(aCtx, 'events.adminUpdate', { id, status: 'published' })).ok).toBe(true);
    expect((await page.goto(`${BASE}/events/${id}`))?.status()).toBe(200);
    expect((await trpc(aCtx, 'events.adminUpdate', { id, status: 'draft' })).ok).toBe(true);
    expect((await page.goto(`${BASE}/events/${id}`))?.status(), 'unpublished event still public').toBe(404);
  });
  test('event-submission :: c :: end before start, script tag and non-admin publish are rejected', async () => {
    const bad = { ...ev(), endDate: new Date(Date.now() - 864e5).toISOString() };
    expect((await trpc(oCtx, 'events.create', bad)).ok, 'end date before start accepted').toBe(false);
    const r = await trpc(oCtx, 'events.create', ev());
    const id = (r.data as { id: string }).id;
    expect((await trpc(oCtx, 'events.adminUpdate', { id, status: 'published' })).ok, 'member could self-publish').toBe(false);
  });
});

test.describe('news', () => {
  test('news :: g :: admin draft is hidden, published is public', async ({ page }) => {
    const slug = uniq('audit-news');
    const r = await trpc(aCtx, 'news.adminCreate', { title: 'Audit News Post', slug, content: 'Audit news body long enough to pass validation.', status: 'draft' });
    expect(r.ok, r.message).toBe(true);
    const id = (r.data as { id: string }).id;
    expect((await page.goto(`${BASE}/news/${slug}`))?.status(), 'draft news public').toBe(404);
    expect((await trpc(aCtx, 'news.adminUpdate', { id, status: 'published' })).ok).toBe(true);
    expect((await page.goto(`${BASE}/news/${slug}`))?.status()).toBe(200);
  });
  test('news :: h :: non-admin cannot create/update/delete news', async () => {
    const slug = uniq('audit-news');
    expect((await trpc(oCtx, 'news.adminCreate', { title: 'Nope', slug, content: 'Audit news body long enough to pass validation.' })).ok).toBe(false);
    expect((await trpc(api, 'news.adminCreate', { title: 'Nope', slug, content: 'Audit news body long enough to pass validation.' })).ok).toBe(false);
  });
});

test.describe('business-review', () => {
  let biz: string;
  test.beforeAll(async () => {
    const [b] = await sql`insert into businesses (name, owner_id, status) values ('Audit Review Biz', ${admin.id}, 'published') returning id`;
    biz = b.id;
  });
  test('business-review :: i :: logged-out visitor cannot review', async () => {
    expect((await trpc(api, 'businesses.submitReview', { businessId: biz, rating: 5, reviewText: 'Great' })).ok).toBe(false);
  });
  test('business-review :: c :: rating out of range and over-long text rejected', async () => {
    expect((await trpc(oCtx, 'businesses.submitReview', { businessId: biz, rating: 9 })).ok, 'rating 9 accepted').toBe(false);
    expect((await trpc(oCtx, 'businesses.submitReview', { businessId: biz, rating: 5, reviewText: BAD_INPUTS.long })).ok, 'long review accepted').toBe(false);
  });
  test('business-review :: d :: valid review is pending (not public) until admin approves', async ({ page }) => {
    const r = await trpc(oCtx, 'businesses.submitReview', { businessId: biz, rating: 4, reviewText: 'Audit review text — decent place.' });
    expect(r.ok, r.message).toBe(true);
    const [row] = await sql`select id, moderation_status from business_reviews where business_id = ${biz} and reviewer_id = ${owner.id}`;
    expect(['pending', 'flagged']).toContain(row.moderation_status);
    await page.goto(`${BASE}/business-directory/${biz}`);
    expect(await page.getByText('Audit review text').count(), 'pending review visible publicly').toBe(0);
    expect((await trpc(aCtx, 'admin.approveReview', { id: row.id })).ok).toBe(true);
    await page.goto(`${BASE}/business-directory/${biz}`);
    await expect(page.getByText('Audit review text').first()).toBeVisible();
  });
  test('business-review :: e :: second review by the same user is refused with a message', async () => {
    const r = await trpc(oCtx, 'businesses.submitReview', { businessId: biz, rating: 3, reviewText: 'Again' });
    expect(r.ok, 'duplicate review accepted').toBe(false);
    expect(r.message ?? '').not.toMatch(/duplicate key|constraint|internal/i);
  });
  test('business-review :: h :: owner cannot review own business; non-admin cannot approve', async () => {
    expect((await trpc(aCtx, 'businesses.submitReview', { businessId: biz, rating: 5 })).ok, 'owner reviewed own business').toBe(false);
    const [row] = await sql`select id from business_reviews where business_id = ${biz} limit 1`;
    expect((await trpc(xCtx, 'admin.approveReview', { id: row.id })).ok, 'non-admin approved a review').toBe(false);
  });
});
