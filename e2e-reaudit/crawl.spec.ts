import fs from 'node:fs';
import path from 'node:path';
import { test, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { BASE, CAPTCHA_OK, fakeIp, createUser, flushRateLimits, loginContext, sql, uniq, type TestUser } from '../e2e-audit/helpers';
import { trpc } from '../e2e-audit/trpc';

// RE-AUDIT crawler. Local throwaway app only (helpers refuse non-local URLs). Output: audit-results/reaudit/*.json
const OUT = path.join('audit-results', 'reaudit');
fs.mkdirSync(OUT, { recursive: true });

type Finding = { kind: string; ctx: string; url: string; detail: string; from?: string };
const findings: Finding[] = [];
const pages: { ctx: string; url: string; status: number; finalUrl: string; chain: string; ms: number }[] = [];
const extLinks = new Map<string, string>(); // url -> first page
const seedLog: string[] = [];
const add = (kind: string, ctx: string, url: string, detail: string, from?: string) => findings.push({ kind, ctx, url, detail: detail.slice(0, 300), from });

const MAX_PER_PATTERN = 3;
const MAX_PAGES = 140;
const DELAY_MS = 100; // local throwaway app only (production is crawled by scripts/reaudit-prod-crawl.mjs at <=2 req/s)

const patternOf = (p: string) => p.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, ':uuid').replace(/\/[^/]*\d[^/]*(?=\/|$)/g, '/:n');
const SKIP = /^\/(api|_next|uploads|socket\.io|private-files)(\/|$)|\.(png|jpe?g|webp|svg|ico|pdf|xml|txt|mp4|css|js|woff2?)$/i;

function norm(href: string, base: string): string | null {
  try {
    const u = new URL(href, base);
    if (u.origin !== BASE) return null;
    u.hash = '';
    return u.pathname.replace(/\/+$/, '') + u.search || '/';
  } catch { return null; }
}

async function seedData(admin: TestUser, member: TestUser, browser: Browser) {
  const a = await loginContext(browser, admin);
  const m = await loginContext(browser, member);
  const step = async (name: string, fn: () => Promise<{ ok: boolean; message?: string; data?: unknown }>) => {
    try { const r = await fn(); seedLog.push(`${r.ok ? 'ok  ' : 'FAIL'} ${name}${r.ok ? '' : ': ' + r.message}`); return r; }
    catch (e) { seedLog.push(`FAIL ${name}: ${(e as Error).message}`); return { ok: false } as { ok: boolean; data?: unknown }; }
  };
  const biz = await step('business register', () => trpc(m, 'businesses.registerBusiness', { name: uniq('Reaudit Cafe'), category: 'restaurant', area: 'Musaffah', address: '1 Test St', phone: '+971501234567', description: 'Reaudit seeded restaurant for crawling.', captchaToken: CAPTCHA_OK }));
  const bid = (biz.data as { id?: string } | undefined)?.id;
  if (bid) {
    await sql`update businesses set status = 'published', verification_status = 'verified' where id = ${bid}`.catch((e: Error) => seedLog.push('FAIL publish business: ' + e.message));
    seedLog.push('ok   business published via sql');
  }
  await step('job', () => trpc(m, 'jobs.create', { title: uniq('Reaudit Job'), company: 'Reaudit Co', location: 'Abu Dhabi', description: 'Reaudit seeded job description text.', jobType: 'full-time', category: 'Other', applyUrl: 'https://example.com/apply', consent: true } as never));
  await step('classified', () => trpc(m, 'classifieds.create', { title: uniq('Reaudit Ad'), category: 'for-sale', condition: 'used', price: 100, description: 'Reaudit seeded classified description.', uaeArea: 'Musaffah', contactPhone: '0501234567', consent: true }));
  await step('event', () => trpc(a, 'events.adminCreate', { title: uniq('Reaudit Event'), description: 'Reaudit seeded event description.', startDate: new Date(Date.now() + 864e5 * 7).toISOString(), endDate: new Date(Date.now() + 864e5 * 7 + 36e5).toISOString(), location: 'Abu Dhabi' } as never));
  await a.close(); await m.close();
}

async function visit(ctx: BrowserContext, ctxName: string, p: string, viewport: { width: number; height: number }, queue: string[], seen: Set<string>, checkLayout: boolean) {
  const page: Page = await ctx.newPage();
  await page.setViewportSize(viewport);
  const consoleErr: string[] = []; const bad: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error' || /hydrat/i.test(m.text())) consoleErr.push(m.text().slice(0, 160)); });
  page.on('pageerror', (e) => consoleErr.push('pageerror: ' + e.message.slice(0, 160)));
  page.on('requestfailed', (r) => { if (!/_next\/static|favicon|googletagmanager|hcaptcha|fonts\./.test(r.url())) bad.push(`FAILED ${r.method()} ${r.url().replace(BASE, '')} ${r.failure()?.errorText}`); });
  page.on('response', (r) => { const s = r.status(); const u = r.url(); if (s >= 400 && u.startsWith(BASE) && !u.includes(p.split('?')[0] + '#')) bad.push(`${s} ${r.request().method()} ${u.replace(BASE, '').slice(0, 140)}`); });
  const t0 = Date.now();
  let status = 0; let finalUrl = p; let chain = ''; let slowIdle = false;
  try {
    const res = await page.goto(BASE + p, { waitUntil: 'load', timeout: 30000 });
    await page.waitForLoadState('networkidle', { timeout: 2500 }).catch(() => { slowIdle = true; });
    status = res?.status() ?? 0; finalUrl = page.url().replace(BASE, '') || '/';
    const hops: string[] = []; let rq = res?.request().redirectedFrom();
    while (rq) { hops.unshift(rq.url().replace(BASE, '') || '/'); rq = rq.redirectedFrom(); }
    chain = hops.length ? [...hops, finalUrl].join(' -> ') : '';
  } catch (e) { add('nav-error', ctxName, p, (e as Error).message); await page.close(); return; }
  pages.push({ ctx: ctxName, url: p, status, finalUrl, chain, ms: Date.now() - t0 });
  if (slowIdle) add('never-idle', ctxName, p, 'network not idle 2.5s after load (polling or hanging request)');
  if (status >= 400) add('http-' + status, ctxName, p, 'page status ' + status);
  if (chain && (chain.split(' -> ').length > 3)) add('redirect-chain', ctxName, p, chain);
  if (finalUrl.split('?')[0] !== p.split('?')[0] && status < 400) add('redirect', ctxName, p, `-> ${finalUrl}`);
  for (const c of [...new Set(consoleErr)].slice(0, 4)) add('console-error', ctxName, p, c);
  for (const b of [...new Set(bad)].slice(0, 6)) add('bad-request', ctxName, p, b);

  const info = await page.evaluate(() => {
    const text = (document.body.innerText || '').trim();
    const main = (document.querySelector('main')?.innerText ?? text).trim();
    const imgs = [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.src && !i.src.startsWith('data:')).map((i) => i.src.slice(0, 120));
    const links = [...document.querySelectorAll('a[href]')].map((a) => ({ href: (a as HTMLAnchorElement).getAttribute('href') ?? '', text: ((a as HTMLElement).innerText || a.getAttribute('aria-label') || '').trim().slice(0, 40), blank: (a as HTMLAnchorElement).target === '_blank', rel: (a as HTMLAnchorElement).rel }));
    const ids = new Set([...document.querySelectorAll('[id]')].map((e) => e.id));
    const keyLike = [...document.querySelectorAll('h1,h2,h3,p,span,button,a,label')].map((e) => (e as HTMLElement).innerText?.trim()).filter((t) => t && t.length < 50 && /^[a-z][a-z0-9]*(\.[a-zA-Z0-9_]+){1,4}$/.test(t)).slice(0, 3);
    return { textLen: main.length, snippet: text.slice(0, 2000), bodyBad: text.match(/\b(undefined|NaN|\[object Object\])\b|\bnull\b/)?.[0] ?? '', imgs, links, ids: [...ids], keyLike, title: document.title, h1: document.querySelectorAll('h1').length, overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 };
  });
  if (info.textLen < 40 && status < 400) add('empty-page', ctxName, p, `main text length ${info.textLen}`);
  if (info.bodyBad) add('bad-text', ctxName, p, `page shows "${info.bodyBad}"`);
  if (/^\s*0\s*$/m.test(info.snippet) && /\b0\s+(results|businesses|jobs|events|members)\b/i.test(info.snippet)) add('zero-state', ctxName, p, 'shows a "0 <things>" count');
  if (/lorem ipsum|coming soon|placeholder|TODO|TBD|sample data/i.test(info.snippet)) add('placeholder-text', ctxName, p, info.snippet.match(/lorem ipsum|coming soon|placeholder|TODO|TBD|sample data/i)?.[0] ?? '');
  for (const i of info.imgs.slice(0, 4)) add('broken-image', ctxName, p, i);
  for (const k of info.keyLike) add('missing-translation-key', ctxName, p, k);
  if (!info.title || /^(undefined|null)$/i.test(info.title)) add('no-title', ctxName, p, `title="${info.title}"`);
  if (info.h1 !== 1 && status < 400) add('h1-count', ctxName, p, `${info.h1} h1 elements`);
  if (checkLayout && info.overflow) add('overflow-' + viewport.width, ctxName, p, 'horizontal overflow');

  for (const l of info.links) {
    const h = l.href.trim();
    if (!h || h === '#' || /^javascript:/i.test(h)) { add('dead-anchor', ctxName, p, `href="${h}" text="${l.text}"`); continue; }
    if (h.startsWith('#')) { if (!info.ids.includes(decodeURIComponent(h.slice(1)))) add('dead-fragment', ctxName, p, `${h} has no target`); continue; }
    if (/^mailto:/i.test(h)) { if (!/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+(\?.*)?$/i.test(h)) add('bad-mailto', ctxName, p, h); continue; }
    if (/^tel:/i.test(h)) { if (!/^tel:\+?[0-9][0-9\s().-]{6,}$/i.test(h)) add('bad-tel', ctxName, p, h); continue; }
    if (/wa\.me|whatsapp\.com/i.test(h)) { if (!/wa\.me\/\+?\d{8,15}|api\.whatsapp\.com\/send\?.*phone=\d{8,15}|wa\.me\/\?text|whatsapp\.com\/send\?(?!.*phone=)/i.test(h)) add('bad-whatsapp', ctxName, p, h); }
    if (/^https?:\/\//i.test(h) && !h.startsWith(BASE)) { if (!extLinks.has(h)) extLinks.set(h, p); if (l.blank && !/noopener/.test(l.rel)) add('blank-no-noopener', ctxName, p, h); continue; }
    const n = norm(h, BASE + p);
    if (n && !SKIP.test(n.split('?')[0]) && !seen.has(n)) {
      const pat = patternOf(n.split('?')[0]);
      const cnt = [...seen].filter((s) => patternOf(s.split('?')[0]) === pat).length;
      if (cnt < MAX_PER_PATTERN && seen.size < MAX_PAGES) { seen.add(n); queue.push(n); }
    }
  }
  // tabs: click each, record client errors
  if (checkLayout) {
    const tabs = page.locator('[role=tab]');
    const nt = Math.min(await tabs.count(), 4);
    for (let i = 0; i < nt; i++) { try { await tabs.nth(i).click({ timeout: 2000 }); } catch (e) { add('tab-unclickable', ctxName, p, `tab ${i}: ${(e as Error).message.split('\n')[0]}`); } }
    const unl = await page.evaluate(() => { const bad: string[] = []; document.querySelectorAll('input:not([type=hidden]):not([type=submit]):not([type=button]), select, textarea').forEach((el) => { const e = el as HTMLInputElement; if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') return; const ok = e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || (e.id && document.querySelector(`label[for="${e.id}"]`)) || e.closest('label'); if (!ok) { const anc = e.closest('form,header,footer,nav,section,main,aside'); bad.push(`${e.tagName.toLowerCase()}[type=${e.type}] ph="${(e.placeholder || '').slice(0, 30)}" in <${anc?.tagName.toLowerCase()}${anc?.id ? '#' + anc.id : ''}>`); } }); return bad; }).catch(() => [] as string[]);
    if (unl.length) add('unlabeled-controls', ctxName, p, unl.slice(0, 5).join(', '));
  }
  await page.close();
}

async function crawl(ctx: BrowserContext, ctxName: string, seeds: string[], viewport = { width: 1280, height: 900 }, checkLayout = true) {
  const queue = [...seeds]; const seen = new Set(seeds);
  while (queue.length) {
    const p = queue.shift() as string;
    await visit(ctx, ctxName, p, viewport, queue, seen, checkLayout);
    await new Promise((r) => setTimeout(r, DELAY_MS));
  }
  return [...seen];
}

test('re-audit crawl', async ({ browser }) => {
  await flushRateLimits();
  const admin = await createUser(await (await import('@playwright/test')).request.newContext(), 'ra-admin', 'admin');
  const member = await createUser(await (await import('@playwright/test')).request.newContext(), 'ra-member');
  await seedData(admin, member, browser);

  // seeds: sitemap + static routes from the filesystem + business/job/etc ids from DB
  const seeds = new Set<string>(['/']);
  const smRes = await fetch(BASE + '/sitemap.xml'); const sm = await smRes.text();
  if (!smRes.ok) add('sitemap', 'anon', '/sitemap.xml', `status ${smRes.status}`);
  for (const m of sm.matchAll(/<loc>([^<]+)<\/loc>/g)) { const n = norm(m[1].replace(/^https?:\/\/[^/]+/, BASE), BASE); if (n) seeds.add(n); else add('sitemap-foreign-host', 'anon', '/sitemap.xml', m[1]); }
  const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : e.name === 'page.tsx' ? [d] : []);
  for (const d of walk('src/app')) {
    const route = d.replace(/\\/g, '/').replace(/^src\/app/, '').split('/').filter((s) => s && !/^\(.*\)$/.test(s)).join('/');
    if (!/\[/.test(route)) seeds.add('/' + route);
  }
  const ids = async (q: string) => (await sql.unsafe(q).catch(() => [])) as unknown as { id: string }[];
  for (const r of await ids("select id from businesses where status='published' limit 3")) { seeds.add('/business-directory/' + r.id); seeds.add(`/business-directory/${r.id}/products`); seeds.add(`/business-directory/${r.id}/qa`); }
  for (const r of await ids("select id from jobs limit 2")) seeds.add('/jobs/' + r.id);
  for (const r of await ids("select id from events limit 2")) seeds.add('/events/' + r.id);
  for (const r of await ids("select id from classifieds limit 2")) seeds.add('/classifieds/' + r.id);
  for (const r of await ids('select id from members limit 2')) seeds.add('/directory/' + r.id);
  // list pages with query params for search/filter/pagination
  for (const q of ['/business-directory?q=cafe', '/business-directory?page=2', '/business-directory?category=restaurant', '/jobs?q=reaudit', '/jobs?page=2', '/events?page=2', '/classifieds?q=ad', '/classifieds?page=2', '/directory?q=audit', '/directory?page=2', '/search?q=cafe', '/healthcare?q=doctor', '/doctors', '/news?page=2', '/business-directory?category=restaurant&area=Musaffah']) seeds.add(q);
  const perPat = new Map<string, number>();
  const seedList = [...seeds].filter((s) => !SKIP.test(s.split('?')[0])).filter((s) => { if (s.includes('?')) return true; const k = patternOf(s); const n = (perPat.get(k) ?? 0) + 1; perPat.set(k, n); return n <= MAX_PER_PATTERN; });
  seedLog.push(`seeds: ${seedList.length}`);

  const mk = async (who: 'anon' | 'member' | 'admin', ui: 'v1' | 'v2', vp = { width: 1280, height: 900 }) => {
    const ctx = who === 'anon' ? await browser.newContext({ baseURL: BASE, viewport: vp, extraHTTPHeaders: { 'x-real-ip': fakeIp(), 'x-forwarded-for': fakeIp() } }) : await loginContext(browser, who === 'admin' ? admin : member, vp);
    await ctx.addCookies([{ name: 'ui_preview', value: ui, url: BASE }]);
    return ctx;
  };
  for (const ui of ['v1', 'v2'] as const) {
    for (const who of ['anon', 'member', 'admin'] as const) {
      if (who === 'admin' && ui === 'v2') continue; // admin UI is not versioned
      const ctx = await mk(who, ui);
      await crawl(ctx, `${who}-${ui}`, seedList);
      await ctx.close();
      fs.writeFileSync(path.join(OUT, 'findings.json'), JSON.stringify({ seedLog, findings, pages, ext: [] }, null, 1));
    }
  }
  // mobile overflow pass (anon, v1 and v2): public pages only
  for (const ui of ['v1', 'v2'] as const) {
    const ctx = await mk('anon', ui, { width: 390, height: 844 });
    const q: string[] = []; const s = new Set(seedList);
    for (const p of seedList.filter((x) => !x.startsWith('/admin')).slice(0, 45)) { await visit(ctx, `anon-${ui}-390`, p, { width: 390, height: 844 }, q, s, true); await new Promise((r) => setTimeout(r, DELAY_MS)); }
    await ctx.close();
  }

  // external links: HEAD (fallback GET), gentle
  const ext: { url: string; from: string; status: number | string }[] = [];
  for (const [u, from] of extLinks) {
    let st: number | string = 0;
    try { let r = await fetch(u, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(10000), headers: { 'user-agent': 'Mozilla/5.0 (re-audit link check)' } }); if (r.status === 405 || r.status === 403) r = await fetch(u, { method: 'GET', redirect: 'follow', signal: AbortSignal.timeout(10000), headers: { 'user-agent': 'Mozilla/5.0 (re-audit link check)' } }); st = r.status; }
    catch (e) { st = 'ERR ' + (e as Error).message.slice(0, 60); }
    ext.push({ url: u, from, status: st });
    if (typeof st === 'string' || st >= 400) add('external-' + (typeof st === 'string' ? 'error' : st), 'all', u, 'external link', from);
    await new Promise((r) => setTimeout(r, 500));
  }
  fs.writeFileSync(path.join(OUT, 'findings.json'), JSON.stringify({ seedLog, findings, pages, ext }, null, 1));
});
