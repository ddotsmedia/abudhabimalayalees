import { test, request as pwRequest } from '@playwright/test';
import { BASE, createUser, loginContext } from '../e2e-audit/helpers';

// Diagnoses why many /admin/* pages never fire the load event in the crawl: time each admin page with plain GETs,
// in the same order the crawl used, and see whether one slow page makes later ones hang.
test('diag admin hang', async ({ browser }) => {
  const admin = await createUser(await pwRequest.newContext(), 'dg-admin', 'admin');
  const ctx = await loginContext(browser, admin);
  const order = ['/admin', '/admin/analytics', '/admin/audit-log', '/admin/businesses', '/admin/case-studies', '/admin/churn-risk', '/admin/citations', '/admin/classifieds', '/admin/community-registrations', '/admin/email', '/admin/events', '/admin/featured-businesses', '/admin/gallery', '/admin/import', '/admin/jobs', '/admin/llh-registrations', '/admin/members', '/admin/news', '/admin/professions', '/admin/pwa/install-stats', '/admin/pwa/offline-usage', '/admin/reports', '/admin/reviews', '/admin/seo-audit', '/admin/settings', '/admin/vault-audit', '/admin/verifications', '/admin/adm-group-registrations'];
  const out: string[] = [];
  for (const p of order) {
    const t0 = Date.now();
    const r = await ctx.request.get(BASE + p, { timeout: 45000, maxRedirects: 0 }).then((x) => `${x.status()} ${Date.now() - t0}ms`).catch((e) => `ERR ${Date.now() - t0}ms ${e.message.slice(0, 40)}`);
    out.push(`${p} ${r}`);
  }
  console.log('DIAG2 ' + out.join(' ; '));
  // now the same via a real page, sequentially, to see the browser-side hang
  const page = await ctx.newPage(); const res: string[] = []; const pend = new Map<string, string>();
  page.on('request', (r) => pend.set(r.url(), r.resourceType()));
  page.on('requestfinished', (r) => pend.delete(r.url()));
  page.on('requestfailed', (r) => pend.delete(r.url()));
  for (const p of order.slice(0, 14)) {
    const t0 = Date.now();
    const ok = await page.goto(BASE + p, { waitUntil: 'load', timeout: 20000 }).then(() => 'ok').catch(() => 'HANG');
    res.push(`${p} ${ok} ${Date.now() - t0}ms`);
    if (ok === 'HANG') { console.log('DIAG4 ' + p + ' pending: ' + [...pend.entries()].map(([u, t]) => t + ' ' + u.replace(BASE, '').slice(0, 110)).join(' | ')); break; }
  }
  console.log('DIAG3 ' + res.join(' ; '));
});
