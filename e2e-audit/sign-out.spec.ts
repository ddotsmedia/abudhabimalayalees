import { test, expect, request as pwRequest } from '@playwright/test';
import { BASE, createUser, loginContext } from './helpers';

// Sign out must be reachable from every menu: website and admin, desktop and phone.
const CASES = [
  { name: 'website, desktop', admin: false, path: '/', width: 1280 },
  { name: 'website, phone', admin: false, path: '/jobs', width: 390 },
  { name: 'dashboard, desktop', admin: false, path: '/dashboard', width: 1280 },
  { name: 'admin panel, desktop', admin: true, path: '/admin', width: 1440 },
  { name: 'admin panel, phone', admin: true, path: '/admin', width: 390 },
];
for (const c of CASES) {
  test(`sign out :: ${c.name}`, async ({ browser }) => {
    // its own account each time: signing out ends the session the helper would otherwise reuse
    const user = await createUser(await pwRequest.newContext(), 'sign-out', c.admin ? 'admin' : undefined);
    const ctx = await loginContext(browser, user);
    const page = await ctx.newPage();
    await page.setViewportSize({ width: c.width, height: 844 });
    await page.goto(BASE + c.path, { waitUntil: 'networkidle' });
    if (c.width < 1024 && !c.path.startsWith('/admin')) await page.getByRole('button', { name: 'Open menu' }).click();
    else await page.getByRole('button', { name: /account/i }).click();
    const out = page.getByRole('button', { name: 'Sign out' }).or(page.getByRole('menuitem', { name: 'Sign out' }));
    await expect(out).toBeVisible();
    expect(await page.getByText('Admin panel', { exact: true }).last().isVisible().catch(() => false)).toBe(c.admin);
    await page.screenshot({ path: `audit-results/shots/sign-out-${c.name.replace(/\W+/g, '-')}.png` });
    // wait for the full reload: a test that starts on the home page is already at that address
    await Promise.all([page.waitForEvent('load'), out.click()]);
    await expect(page).toHaveURL(`${BASE}/`);
    expect(await (await ctx.request.get(`${BASE}/api/auth/get-session`)).json()).toBeNull();
    await page.goto(`${BASE}/dashboard`);
    await expect(page).toHaveURL(/\/login/);
    await ctx.close();
  });
}
