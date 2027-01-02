import fs from 'node:fs';
import path from 'node:path';
import { test, request as pwRequest, type BrowserContext, type Page } from '@playwright/test';
import { BASE, createUser, flushRateLimits, loginContext, unlabeledControls, type TestUser } from '../e2e-audit/helpers';

// RE-AUDIT functional sweep (read-only intent: empty-form submits, searches, clicks; no successful submissions).
const OUT = path.join('audit-results', 'reaudit');
fs.mkdirSync(OUT, { recursive: true });
type Row = { area: string; target: string; result: 'ok' | 'issue' | 'info'; detail: string };
const rows: Row[] = [];
const rec = (area: string, target: string, result: Row['result'], detail: string) => rows.push({ area, target, result, detail: detail.slice(0, 300) });

function watch(page: Page) {
  const errs: string[] = [];
  page.on('response', (r) => { if (r.status() >= 500 && r.url().startsWith(BASE)) errs.push(`${r.status()} ${r.request().method()} ${r.url().replace(BASE, '').slice(0, 120)}`); });
  page.on('pageerror', (e) => errs.push('pageerror ' + e.message.slice(0, 120)));
  return errs;
}

const FORM_ROUTES = ['/login', '/register', '/forgot-password', '/contact', '/business-register', '/jobs/new', '/classifieds/new', '/events/new', '/adm-group-registration', '/adm-llh-privilege-card', '/advertise', '/profile', '/settings/notifications', '/complete-profile', '/membership', '/business-directory', '/jobs', '/events', '/classifieds', '/directory', '/healthcare'];

async function formSweep(ctx: BrowserContext, who: string) {
  for (const route of FORM_ROUTES) {
    const page = await ctx.newPage(); const errs = watch(page);
    try {
      await page.goto(BASE + route, { waitUntil: 'load', timeout: 30000 });
      const final = page.url().replace(BASE, '');
      if (final.split('?')[0] !== route) { rec('forms', `${who} ${route}`, 'info', `redirected to ${final}`); await page.close(); continue; }
      const forms = await page.locator('form').count();
      if (!forms) { rec('forms', `${who} ${route}`, 'info', 'no <form> on page'); await page.close(); continue; }
      const unl = await unlabeledControls(page);
      if (unl.length) rec('forms', `${who} ${route}`, 'issue', `unlabeled controls: ${unl.slice(0, 6).join(', ')}`);
      const btn = page.locator('form button[type=submit], form button:not([type])').first();
      if (await btn.count() && await btn.isEnabled()) {
        await btn.click({ timeout: 3000 }).catch(() => undefined);
        await page.waitForTimeout(800);
        const shown = await page.locator('[role=alert], [aria-invalid=true], .text-red-600, .text-destructive, :invalid').count();
        const ok = await page.getByText(/success|thank you|submitted/i).count();
        rec('forms', `${who} ${route}`, shown ? 'ok' : 'issue', shown ? 'empty submit shows validation' : ok ? 'empty submit looked like SUCCESS' : 'empty submit shows no validation feedback');
      }
    } catch (e) { rec('forms', `${who} ${route}`, 'issue', (e as Error).message.split('\n')[0]); }
    if (errs.length) rec('forms', `${who} ${route}`, 'issue', `server errors: ${[...new Set(errs)].join(' | ')}`);
    await page.close();
  }
}

async function searchSweep(ctx: BrowserContext) {
  for (const route of ['/business-directory', '/jobs', '/events', '/classifieds', '/directory', '/healthcare', '/search', '/news']) {
    const page = await ctx.newPage(); const errs = watch(page);
    try {
      await page.goto(BASE + route, { waitUntil: 'load', timeout: 30000 });
      const box = page.locator('input[type=search], input[name=q], input[placeholder*="earch" i], input[aria-label*="earch" i]').first();
      if (!(await box.count())) rec('search', route, 'info', 'no search box found');
      else {
        const before = await page.locator('main').innerText();
        await box.fill('zzzz-no-such-thing'); await box.press('Enter'); await page.waitForTimeout(1500);
        const after = await page.locator('main').innerText();
        const url = page.url().replace(BASE, '');
        rec('search', route, before === after && !/q=|search=/.test(url) ? 'issue' : 'ok', before === after && !/q=|search=/.test(url) ? 'search had no visible effect (no URL change, same content)' : `search changed view (${url})`);
        if (!/no (results|matches)|nothing|not found|0 /i.test(after) && after === before) rec('search', route, 'info', 'no empty-results message for nonsense query');
      }
      const next = page.locator('a[rel=next], a:has-text("Next"), button:has-text("Next"), [aria-label*="next page" i]').first();
      if (await next.count()) { await next.click({ timeout: 3000 }).catch((e) => rec('search', route, 'issue', 'pagination next not clickable: ' + e.message.split('\n')[0])); await page.waitForTimeout(800); rec('search', route, 'ok', `pagination next -> ${page.url().replace(BASE, '')}`); }
      else rec('search', route, 'info', 'no pagination control (may be a single page of data)');
    } catch (e) { rec('search', route, 'issue', (e as Error).message.split('\n')[0]); }
    if (errs.length) rec('search', route, 'issue', `server errors: ${[...new Set(errs)].join(' | ')}`);
    await page.close();
  }
}

async function adminSweep(ctx: BrowserContext) {
  const page = await ctx.newPage(); const errs = watch(page);
  await page.goto(BASE + '/admin', { waitUntil: 'load' });
  const links = await page.$$eval('a[href^="/admin"]', (as) => [...new Set(as.map((a) => (a as HTMLAnchorElement).getAttribute('href') as string))]);
  rec('admin', '/admin', 'info', `${links.length} admin links in nav`);
  for (const l of links) {
    const before = errs.length;
    try {
      const res = await page.goto(BASE + l, { waitUntil: 'load', timeout: 30000 }); await page.waitForLoadState('networkidle', { timeout: 2500 }).catch(() => undefined);
      const tabs = page.locator('[role=tab]'); const nt = Math.min(await tabs.count(), 6);
      for (let i = 0; i < nt; i++) await tabs.nth(i).click({ timeout: 2000 }).catch(() => undefined);
      const btns = await page.locator('main button:visible').count();
      rec('admin', l, (res?.status() ?? 0) >= 400 || errs.length > before ? 'issue' : 'ok', `status ${res?.status()}, ${btns} buttons, ${nt} tabs${errs.length > before ? ', errors: ' + errs.slice(before).join(' | ') : ''}`);
    } catch (e) { rec('admin', l, 'issue', (e as Error).message.split('\n')[0]); }
  }
  await page.close();
}

test('re-audit functions', async ({ browser }) => {
  await flushRateLimits();
  const shared = await pwRequest.newContext();
  const admin: TestUser = await createUser(shared, 'rf-admin', 'admin');
  const member: TestUser = await createUser(shared, 'rf-member');

  const anon = await browser.newContext({ baseURL: BASE });
  await formSweep(anon, 'anon');
  const m = await loginContext(browser, member);
  await formSweep(m, 'member');
  await searchSweep(m);
  const a = await loginContext(browser, admin);
  await adminSweep(a);

  // language + ui switch + auth round trip + notifications
  const page = await m.newPage(); const errs = watch(page);
  await page.goto(BASE + '/', { waitUntil: 'load' });
  const lang = await page.locator('[aria-label*="language" i], [hreflang], button:has-text("മലയാളം"), a:has-text("മലയാളം"), select[name*=lang i]').count();
  rec('language', '/', lang ? 'ok' : 'issue', lang ? 'a language switch control exists' : 'no language switch found (site has no en/ml toggle)');
  const ml = (await page.locator('body').innerText()).match(/[ഀ-ൿ]+/g)?.length ?? 0;
  rec('language', '/', 'info', `${ml} Malayalam-script text runs on home page`);
  const home1 = await page.content();
  await page.goto(BASE + '/?ui=v2', { waitUntil: 'load' });
  const home2 = await page.content();
  rec('ui-switch', '/?ui=v2', home1 === home2 ? 'issue' : 'ok', home1 === home2 ? 'v2 preview renders identical HTML to v1' : 'v2 preview differs from v1');
  await page.goto(BASE + '/?ui=v1', { waitUntil: 'load' });
  await page.goto(BASE + '/notifications', { waitUntil: 'load' });
  rec('notifications', '/notifications', (await page.locator('main').innerText()).length > 20 ? 'ok' : 'issue', 'page renders');
  const bell = await page.locator('[aria-label*="notification" i]').count();
  rec('notifications', 'header bell', bell ? 'ok' : 'issue', bell ? 'bell present' : 'no notification bell in header when signed in');
  await page.goto(BASE + '/', { waitUntil: 'load' });
  const out = page.locator('button:has-text("Log out"), button:has-text("Sign out"), a:has-text("Log out"), a:has-text("Sign out"), button:has-text("Logout")').first();
  if (!(await out.count())) { await page.locator('[aria-label*="account" i], [aria-label*="user menu" i], [aria-label*="profile" i], header button:has(img), header [role=button]').first().click({ timeout: 2000 }).catch(() => undefined); }
  const out2 = page.locator('button:has-text("Log out"), button:has-text("Sign out"), a:has-text("Log out"), a:has-text("Sign out"), [role=menuitem]:has-text("out")').first();
  if (await out2.count()) {
    await out2.click({ timeout: 3000 }).catch(() => undefined); await page.waitForTimeout(1500);
    await page.goto(BASE + '/dashboard', { waitUntil: 'load' });
    rec('auth', 'logout', /login/.test(page.url()) ? 'ok' : 'issue', `after logout /dashboard -> ${page.url().replace(BASE, '')}`);
  } else rec('auth', 'logout', 'issue', 'no visible Log out control found for a signed-in member');
  if (errs.length) rec('misc', 'server errors', 'issue', [...new Set(errs)].join(' | '));
  fs.writeFileSync(path.join(OUT, 'functions.json'), JSON.stringify(rows, null, 1));
});
