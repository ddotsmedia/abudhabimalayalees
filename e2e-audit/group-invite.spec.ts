import { test, expect } from '@playwright/test';
import { BASE, flushRateLimits, sql, uniq } from './helpers';

// The WhatsApp group link: on the screen after registering, and behind the button at the top of every page.
const LINK = /^https:\/\/chat\.whatsapp\.com\/\w+$/;
const phone = `05${Math.floor(10_000_000 + Math.random() * 89_999_999)}`.replace(/^05\d/, '050');
test.beforeAll(flushRateLimits);

test('join button opens the group after both registrations', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto(`${BASE}/adm-group-registration`, { waitUntil: 'networkidle' });
  expect(await page.content()).not.toContain('chat.whatsapp.com');
  const boxes = page.locator('form input:not([type=checkbox])');
  const values = [uniq('Invite Test'), phone, 'Musaffah', 'Guruvayur', 'Thrissur', 'Nurse'];
  expect(await boxes.count()).toBe(values.length);
  for (const [i, v] of values.entries()) await boxes.nth(i).fill(v);
  await page.getByRole('checkbox').click();
  await page.locator('form button[type=submit]').click();
  await expect(page.getByTestId('member-number')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('a', { hasText: 'വാട്സ്ആപ്പ് ഗ്രൂപ്പിൽ ചേരുക' })).toHaveAttribute('href', LINK, { timeout: 30_000 });

  await page.goto(`${BASE}/adm-llh-privilege-card`, { waitUntil: 'networkidle' });
  expect(await page.content()).not.toContain('chat.whatsapp.com');
  await expect(page.locator('#memberNo')).toHaveValue(/ADM-/);
  for (const box of await page.locator('form').getByRole('checkbox').all()) await box.click();
  await page.locator('form button[type=submit]').click();
  await expect(page.locator('a', { hasText: 'വാട്സ്ആപ്പ് ഗ്രൂപ്പിൽ ചേരുക' })).toHaveAttribute('href', LINK, { timeout: 30_000 });
  const [r] = await sql`select count(*)::int as n from llh_registrations where whatsapp_number = ${'+971' + phone.slice(1)}`;
  expect(r.n).toBe(1);
});

test('the top button on every page opens the group', async ({ page, request }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await expect(page.getByRole('link', { name: 'Join WhatsApp group' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
  const res = await request.get(`${BASE}/api/whatsapp-group`, { maxRedirects: 0 });
  expect(res.status()).toBe(302);
  expect(res.headers().location).toMatch(LINK);
});
