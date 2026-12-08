import { execSync } from 'node:child_process';
import { test, request as pwRequest } from '@playwright/test';
import { BASE, appLog, createUser, flushRateLimits, loginContext } from '../e2e-audit/helpers';

// Final admin-hang diagnostic (hard cap 8 min): A) one tab navigating sequentially, B) fresh tab per navigation.
// At the first hang: server-side sockets to :3100, app.log tail, unfinished requests, whether the server still answers.
const ROUTES = ['/admin', '/admin/analytics', '/admin/audit-log', '/admin/businesses', '/admin/case-studies', '/admin/churn-risk', '/admin/citations', '/admin/classifieds', '/admin/community-registrations', '/admin/email', '/admin/events', '/admin/featured-businesses', '/admin/gallery', '/admin/import'];
const sh = (c: string) => { try { return execSync(c, { timeout: 5000 }).toString().trim(); } catch (e) { return 'ERR ' + String(e).slice(0, 60); } };
const race = <T,>(p: Promise<T>, ms: number, d: T) => Promise.race([p, new Promise<T>((r) => setTimeout(() => r(d), ms))]);

test('admin-diag2', async ({ browser }) => {
  test.setTimeout(8 * 60_000);
  await flushRateLimits();
  const admin = await createUser(await pwRequest.newContext(), 'ad2-admin', 'admin');
  for (const mode of ['A-one-tab', 'B-fresh-tab-each'] as const) {
    const ctx = await loginContext(browser, admin);
    let page = await ctx.newPage();
    const pend = new Map<unknown, string>();
    const hook = (pg: typeof page) => { pg.on('request', (r) => pend.set(r, `${r.resourceType()} ${r.url().replace(BASE, '').slice(0, 70)}`)); pg.on('requestfinished', (r) => pend.delete(r)); pg.on('requestfailed', (r) => pend.delete(r)); };
    hook(page);
    let ok = 0;
    for (const p of ROUTES) {
      if (mode === 'B-fresh-tab-each') { await race(page.close(), 3000, undefined); page = await ctx.newPage(); hook(page); }
      const good = await page.goto(BASE + p, { waitUntil: 'load', timeout: 12_000 }).then(() => true).catch(() => false);
      if (good) { ok++; continue; }
      const probe = await race(pwRequest.newContext().then((a) => a.get(BASE + '/api/health', { timeout: 4000 }).then((r) => String(r.status()))).catch(() => 'no-answer'), 6000, 'no-answer');
      console.log(`DIAG5 ${mode} ok=${ok} HANG at ${p}; fresh-client health probe=${probe}`);
      console.log(`DIAG5 ${mode} unfinished=[${[...pend.values()].join(' | ')}]`);
      console.log(`DIAG5 ${mode} established :3100 total=${sh("ss -tan 2>/dev/null | grep -c ':3100.*ESTAB'")}; by-state=${sh("ss -tan 2>/dev/null | grep ':3100' | awk '{print $1}' | sort | uniq -c | tr '\n' ' '")}`);
      console.log(`DIAG5 ${mode} chrome sockets=${sh("ss -tanp 2>/dev/null | grep -c chrome")}; node rss/cpu=${sh("ps -eo pid,pcpu,rss,args --sort=-pcpu | grep -E 'next|node' | grep -v grep | head -3 | cut -c1-110")}`);
      console.log(`DIAG5 ${mode} app.log tail=${appLog().split('\n').slice(-12).join(' // ').slice(-900)}`);
      break;
    }
    if (ok === ROUTES.length) console.log(`DIAG5 ${mode} no hang: all ${ok} loaded`);
    await race(ctx.close(), 4000, undefined);
  }
});
