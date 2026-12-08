import { test, request as pwRequest } from '@playwright/test';
import { BASE, createUser, flushRateLimits, loginContext } from '../e2e-audit/helpers';

// Diagnoses the admin hang. A) /api/admin/live blocked -> do all pages load? B) normal -> what is in flight at the first hang,
// and do the hang pages recover when the stream is closed from the page?
const ROUTES = ['/admin', '/admin/analytics', '/admin/audit-log', '/admin/businesses', '/admin/case-studies', '/admin/churn-risk', '/admin/citations', '/admin/classifieds', '/admin/community-registrations', '/admin/email', '/admin/events', '/admin/featured-businesses', '/admin/gallery', '/admin/import'];

test('admin-diag2', async ({ browser }) => {
  test.setTimeout(20 * 60_000);
  await flushRateLimits();
  const admin = await createUser(await pwRequest.newContext(), 'ad2-admin', 'admin');
  async function pass(label: string, block: boolean, maxHang: number, routes: string[] = ROUTES) {
    const ctx = await loginContext(browser, admin);
    const page = await ctx.newPage();
    if (block) await page.route('**/api/admin/live', (r) => r.abort());
    const pend = new Map<unknown, string>();
    page.on('request', (r) => pend.set(r, `${r.resourceType()} ${r.url().replace(BASE, '').slice(0, 90)}`));
    const fin = (r: unknown) => pend.delete(r);
    page.on('requestfinished', fin); page.on('requestfailed', fin);
    let ok = 0, hang = 0; const out: string[] = [];
    for (const p of routes) {
      const t0 = Date.now();
      const good = await page.goto(BASE + p, { waitUntil: 'load', timeout: 12_000 }).then(() => true).catch(() => false);
      good ? ok++ : hang++;
      if (!good) {
        const pn = [...pend.values()].join(' | ');
        const sockets = await page.evaluate(() => performance.getEntriesByType('resource').filter((e) => (e as PerformanceResourceTiming).responseEnd === 0).map((e) => e.name.slice(-60))).catch(() => ['evaluate-failed']);
        out.push(`HANG ${p} ${Date.now() - t0}ms pending=[${pn}] perfUnfinished=${JSON.stringify(sockets)}`);
        if (hang >= maxHang) break;
      }
    }
    console.log(`DIAG2 ${label} ok=${ok} hang=${hang}`);
    for (const o of out) console.log(`DIAG2 ${label} ${o}`);
    await ctx.close();
  }
  await pass('C-classifieds-first', false, 1, ['/admin/classifieds']);
  await pass('D-reversed-no-classifieds', false, 2, [...ROUTES].reverse().filter((r) => r !== '/admin/classifieds'));
  await pass('E-classifieds-alone-stream-blocked', true, 1, ['/admin/classifieds']);
});
