import fs from 'node:fs';
import path from 'node:path';
import { test, request as pwRequest } from '@playwright/test';
import { BASE, createUser, flushRateLimits, loginContext } from '../e2e-audit/helpers';

// Admin-only re-crawl (v1): one admin, ONE browser page navigating sequentially (the original hang scenario),
// two passes over every admin route. Results are appended to audit-results/reaudit/admin-only.json as it goes.
const OUT = path.join('audit-results', 'reaudit');
fs.mkdirSync(OUT, { recursive: true });
const ROUTES = ['/admin', '/admin/analytics', '/admin/audit-log', '/admin/businesses', '/admin/case-studies', '/admin/churn-risk', '/admin/citations', '/admin/classifieds', '/admin/community-registrations', '/admin/email', '/admin/events', '/admin/featured-businesses', '/admin/gallery', '/admin/import', '/admin/jobs', '/admin/llh-registrations', '/admin/members', '/admin/news', '/admin/professions', '/admin/pwa/install-stats', '/admin/pwa/offline-usage', '/admin/reports', '/admin/reviews', '/admin/seo-audit', '/admin/settings', '/admin/vault-audit', '/admin/verifications', '/admin/adm-group-registrations'];

test('admin-only re-crawl', async ({ browser }) => {
  test.setTimeout(30 * 60_000);
  await flushRateLimits();
  const admin = await createUser(await pwRequest.newContext(), 'ao-admin', 'admin');
  const ctx = await loginContext(browser, admin);
  const page = await ctx.newPage();
  const open = new Map<string, string>();
  let gs: number[] = [];
  page.on('request', (r) => open.set(r.url() + '#' + Math.random(), r.url()));
  const live = new Set<unknown>();
  page.on('request', (r) => { if (r.url().includes('/api/admin/live')) live.add(r); });
  const done = (r: { url(): string }) => { if (r.url().includes('/api/admin/live')) live.delete(r); };
  page.on('requestfinished', done);
  page.on('requestfailed', done);
  page.on('response', (r) => { if (r.url().includes('/api/auth/get-session')) gs.push(r.status()); });
  const rows: unknown[] = [];
  let loaded = 0, timedOut = 0, n429 = 0, maxSse = 0;
  for (let pass = 1; pass <= 2; pass++) {
    for (const p of ROUTES) {
      gs = [];
      const t0 = Date.now();
      const ok = await page.goto(BASE + p, { waitUntil: 'load', timeout: 25_000 }).then(() => true).catch(() => false);
      await page.waitForTimeout(1500);
      const sse = live.size;
      maxSse = Math.max(maxSse, sse);
      const c429 = gs.filter((s) => s === 429).length;
      n429 += c429;
      ok ? loaded++ : timedOut++;
      rows.push({ pass, path: p, loaded: ok, ms: Date.now() - t0, getSession: gs, sseOpen: sse });
      fs.writeFileSync(path.join(OUT, 'admin-only.json'), JSON.stringify({ loaded, timedOut, n429, maxSse, rows }, null, 1));
      await page.waitForTimeout(500);
    }
  }
  console.log(`ADMINONLY loaded=${loaded} timedOut=${timedOut} getSession429=${n429} maxOpenSsePerPage=${maxSse} pages=${rows.length}`);
  console.log('ADMINONLY ' + (rows as { pass: number; path: string; loaded: boolean; ms: number; sseOpen: number }[]).filter((r) => !r.loaded || r.sseOpen > 1).map((r) => `${r.pass}:${r.path}:${r.loaded ? 'ok' : 'TIMEOUT'}:sse${r.sseOpen}`).join(' ') || 'ADMINONLY no anomalies');
});
