import { test, request as pwRequest } from '@playwright/test';
import { BASE, createUser, loginContext } from '../e2e-audit/helpers';

// Diagnoses why many /admin/* pages never fire the load event in the crawl.
test('diag admin hang', async ({ browser }) => {
  const admin = await createUser(await pwRequest.newContext(), 'dg-admin', 'admin');
  const ctx = await loginContext(browser, admin);
  for (const p of ['/admin/events', '/admin/settings', '/admin/audit-log', '/admin/members']) {
    const t0 = Date.now();
    const raw = await ctx.request.get(BASE + p, { timeout: 60000, maxRedirects: 0 }).then((r) => `${r.status()} ${Date.now() - t0}ms ${r.headers()['content-type']}`).catch((e) => 'ERR ' + e.message.slice(0, 60));
    const page = await ctx.newPage();
    const pending = new Map<string, number>(); const done: string[] = [];
    page.on('request', (r) => pending.set(r.url(), Date.now()));
    page.on('requestfinished', (r) => { pending.delete(r.url()); });
    page.on('requestfailed', (r) => { pending.delete(r.url()); done.push('FAILED ' + r.url().slice(0, 100)); });
    const t1 = Date.now();
    await page.goto(BASE + p, { waitUntil: 'commit', timeout: 30000 }).catch(() => undefined);
    await page.waitForLoadState('load', { timeout: 15000 }).then(() => done.push('load fired after ' + (Date.now() - t1) + 'ms')).catch(() => done.push('load NOT fired in 15s'));
    const stuck = [...pending.keys()].map((u) => u.replace(BASE, '').slice(0, 120));
    console.log(`DIAG ${p} raw=[${raw}] ${done.join('; ')} pending=[${stuck.join(' | ')}]`);
    await page.close();
  }
});
