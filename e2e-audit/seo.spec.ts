import { test, expect, request as pwRequest, type Page } from '@playwright/test';
import { BASE, createUser, sql, uniq } from './helpers';

// What search engines and AI assistants read: titles, sharing data, structured data, sitemap, robots.txt and llms.txt.
const PAGES = ['/', '/about', '/community', '/contact', '/gallery', '/healthcare', '/industries', '/info', '/membership', '/news', '/jobs', '/events', '/classifieds',
  '/business-directory', '/adm-group-registration', '/adm-llh-privilege-card', '/privacy', '/terms', '/advertise'];
const GUIDE = `Seo guide ${uniq('g')}`;
const NEWS = `Seo news ${uniq('n')}`;
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');

test.beforeAll(async () => {
  await sql`insert into info_articles (title, slug, category, summary, content, status, published_at, source_name, source_url, last_verified_at)
    values (${GUIDE}, ${slug(GUIDE)}, 'residency', 'Short summary', 'Body text of the guide', 'published', now(), 'Official source', 'https://u.ae/en', now())`;
  const author = await createUser(await pwRequest.newContext(), 'seo-author', 'admin');
  await sql`insert into posts (author_id, title, slug, excerpt, content, category, status, published_at) values (${author.id}, ${NEWS}, ${slug(NEWS)}, 'Short excerpt', 'Body text of the post', 'news', 'published', now())`;
});
test.afterAll(async () => {
  await sql`delete from info_articles where slug = ${slug(GUIDE)}`;
  await sql`delete from posts where slug = ${slug(NEWS)}`;
});

const attr = (page: Page, sel: string, name = 'content') => page.locator(sel).first().getAttribute(name, { timeout: 5000 }).catch(() => null);
const types = async (page: Page) => (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t)['@type'] as string);

test('every public page has its own title, description, address and share title', async ({ page }) => {
  test.setTimeout(240_000);
  const titles = new Map<string, string>();
  for (const p of PAGES) {
    await page.goto(BASE + p, { waitUntil: 'domcontentloaded' });
    const title = await page.title();
    expect(titles.get(title), `${p} has the same title as ${titles.get(title)}`).toBeUndefined();
    titles.set(title, p);
    expect((await attr(page, 'meta[name="description"]'))?.length ?? 0, `${p} description`).toBeGreaterThan(40);
    expect(new URL((await attr(page, 'link[rel="canonical"]', 'href')) ?? 'x:', BASE).pathname, `${p} canonical`).toBe(p);
    expect(await attr(page, 'meta[property="og:title"]'), `${p} share title`).toBe(title);
    expect(await attr(page, 'meta[property="og:image"]'), `${p} share image`).toBeTruthy();
    expect(await page.locator('h1').count(), `${p} h1`).toBe(1);
  }
});

test('structured data is on the pages that need it', async ({ page }) => {
  const want: [string, string[]][] = [
    ['/', ['Organization', 'WebSite']],
    ['/about', ['FAQPage']],
    ['/adm-llh-privilege-card', ['FAQPage']],
    [`/info/residency/${slug(GUIDE)}`, ['Article', 'BreadcrumbList']],
    [`/news/${slug(NEWS)}`, ['NewsArticle', 'BreadcrumbList']],
  ];
  for (const [p, t] of want) {
    await page.goto(BASE + p, { waitUntil: 'domcontentloaded' });
    expect(await types(page), p).toEqual(expect.arrayContaining(t));
  }
});

test('closed card answers and news posts are in the first HTML', async ({ request }) => {
  expect(await (await request.get(`${BASE}/news`)).text()).toContain(NEWS);
  const card = (await (await request.get(`${BASE}/adm-llh-privilege-card`)).text()).replace(/<script[\s\S]*?<\/script>/g, '');
  expect(card).toContain('only one person needs to apply');
});

test('sitemap has the real pages and no empty ones', async ({ request }) => {
  const xml = await (await request.get(`${BASE}/sitemap.xml`)).text();
  for (const p of ['/adm-group-registration', '/adm-llh-privilege-card', '/about', '/info', `/info/residency/${slug(GUIDE)}`, `/news/${slug(NEWS)}`]) expect(xml, p).toContain(`${p}</loc>`);
  const [{ n }] = await sql`select count(distinct category_id)::int as n from products where is_active`;
  if (n === 0) expect(xml).not.toContain('/categories/');
  expect((await request.get(`${BASE}/sitemaps/info.xml`)).status()).toBe(200);
});

test('empty categories and guide topics are kept out of search results', async ({ page }) => {
  const [c] = await sql`select slug from product_categories c where parent_id is not null and not exists (select 1 from product_categories x where x.parent_id = c.id) and not exists (select 1 from products p where p.category_id = c.id) limit 1`;
  if (c) {
    await page.goto(`${BASE}/categories/${c.slug}`, { waitUntil: 'domcontentloaded' });
    expect(await attr(page, 'meta[name="robots"]')).toContain('noindex');
  }
  await page.goto(`${BASE}/info/residency`, { waitUntil: 'domcontentloaded' });
  expect((await attr(page, 'meta[name="robots"]')) ?? '').not.toContain('noindex');
});

test('robots.txt welcomes AI search but not private pages; llms.txt lists public pages only', async ({ request }) => {
  const robots = await (await request.get(`${BASE}/robots.txt`)).text();
  const ai = robots.split(/\n\s*\n/).find((b) => b.includes('OAI-SearchBot')) ?? '';
  for (const s of ['PerplexityBot', 'Claude-SearchBot', 'Allow: /', 'Disallow: /admin', 'Disallow: /dashboard']) expect(ai).toContain(s);
  expect(robots).not.toContain('Crawl-delay');
  const llms = await (await request.get(`${BASE}/llms.txt`)).text();
  expect(llms).toMatch(/^# Abudhabi Malayalees/);
  expect(llms).toContain(GUIDE);
  expect(llms).not.toMatch(/\/(admin|dashboard|directory)\b/);
});

test('copies on test addresses are kept out of search results', async ({ request }) => {
  const headers = { host: 'preview.abudhabimalayalees.com' };
  expect((await request.get(`${BASE}/about`, { headers })).headers()['x-robots-tag']).toContain('noindex');
  expect((await request.get(`${BASE}/about`)).headers()['x-robots-tag'] ?? '').not.toContain('noindex');
});

test('main pages answer common questions, and AI guide file and feed are served', async ({ page, request }) => {
  for (const p of ['/adm-group-registration', '/jobs', '/events', '/business-directory', '/associations']) {
    await page.goto(BASE + p, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Common questions' }), p).toBeVisible();
    expect(await types(page), p).toEqual(expect.arrayContaining(['FAQPage', 'BreadcrumbList']));
  }
  expect(await types(page)).toContain('ItemList');
  const full = await (await request.get(`${BASE}/llms-full.txt`)).text();
  expect(full).toContain(GUIDE);
  expect(full).toContain('Body text of the guide');
  const feed = await request.get(`${BASE}/feed.xml`);
  expect(feed.headers()['content-type']).toContain('application/rss+xml');
  expect(await feed.text()).toContain(NEWS);
});
