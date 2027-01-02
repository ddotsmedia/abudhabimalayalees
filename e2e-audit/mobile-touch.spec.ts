import { test, expect, request, type Page } from '@playwright/test';
import { BASE, createUser, flushRateLimits, loginContext } from './helpers';

// On a phone every button, box and separate link is big enough for a finger, and no box makes an iPhone zoom in.
const PUBLIC = '/ /login /register /forgot-password /adm-group-registration /adm-llh-privilege-card /ask /associations /business-directory /business-directory/search /classifieds /community /contact /events /gallery /healthcare /info /jobs /membership /news /norka /partners /rooms /search?q=a /travel'.split(' ');
const MEMBER = '/dashboard /profile /complete-profile /edit-registration /notifications /ask/new /events/new /jobs/new /classifieds/new /business-register /business-settings /business-settings/citations'.split(' ');
const ADMIN = '/admin /admin/adm-group-registrations /admin/llh-registrations /admin/approvals /admin/members /admin/jobs /admin/events /admin/classifieds /admin/businesses /admin/info /admin/settings /admin/partners /admin/news'.split(' ');

const problems = () => {
  const out: string[] = [];
  const shown = (e: Element) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && !e.closest('[aria-hidden=true],[inert],.sr-only'); };
  const name = (e: Element) => `${e.tagName.toLowerCase()} "${((e as HTMLElement).innerText || e.getAttribute('aria-label') || e.id).trim().replace(/\s+/g, ' ').slice(0, 40)}"`;
  if (document.documentElement.scrollWidth > document.documentElement.clientWidth) out.push('page slides sideways');
  for (const e of document.querySelectorAll('a[href],button:not(:disabled),input:not([type=hidden],[type=file]),select,textarea,[role=combobox]')) {
    if (!shown(e)) continue;
    const box = e.matches('input,select,textarea'), tick = e.matches('[type=checkbox],[type=radio]');
    if (box && !tick && !e.matches('[type=range]') && parseFloat(getComputedStyle(e).fontSize) < 16) out.push(`zooms: ${name(e)}`);
    // A link inside a sentence is as high as the line.
    const inText = e.tagName === 'A' && getComputedStyle(e).display === 'inline' && (e.parentElement?.innerText.trim().length ?? 0) > (e as HTMLElement).innerText.trim().length + 2;
    if (inText) continue;
    // A search box can be one line inside a big frame that is a label.
    const r = ((tick || box) && e.closest('label') ? e.closest('label')! : e).getBoundingClientRect();
    if (Math.min(r.width, r.height) < 23.5) out.push(`small ${Math.round(r.width)}x${Math.round(r.height)}: ${name(e)}`);
    else if (e.matches('[data-slot=button],[data-slot=input]') && r.height < 43.5) out.push(`low ${Math.round(r.height)}: ${name(e)}`);
  }
  return [...new Set(out)];
};
async function check(page: Page, paths: string[]) {
  const bad: Record<string, string[]> = {};
  for (const path of paths) {
    await page.goto(BASE + path, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForLoadState('networkidle', { timeout: 8_000 }).catch(() => {});
    const found = await page.evaluate(problems);
    if (found.length) bad[path] = found.slice(0, 12);
  }
  expect(bad).toEqual({});
}
test.beforeAll(flushRateLimits);
test('public pages', async ({ browser }) => {
  test.setTimeout(400_000);
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await check(page, PUBLIC);
  await expect(page.locator('header').getByRole('link', { name: 'Search' }).first()).toBeVisible();
  await ctx.close();
});
for (const [who, paths] of [['member', MEMBER], ['admin', ADMIN]] as const) {
  test(`${who} pages`, async ({ browser }) => {
    test.setTimeout(400_000);
    const user = await createUser(await request.newContext({ baseURL: BASE }), `touch${who}`, who === 'admin' ? 'admin' : undefined);
    const ctx = await loginContext(browser, user, { width: 360, height: 740 });
    await check(await ctx.newPage(), [...paths]);
    await ctx.close();
  });
}
