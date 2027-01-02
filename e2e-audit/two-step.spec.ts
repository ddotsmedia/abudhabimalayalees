import { createHmac } from 'node:crypto';
import { test, expect, request } from '@playwright/test';
import { BASE, createUser, fakeIp, flushRateLimits, loginContext } from './helpers';

function totp(secret: string, at = Date.now()) {
  const bits = [...secret.replace(/=+$/, '')].map((c) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5, '0')).join('');
  const key = Buffer.from((bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(at / 30_000)));
  const h = createHmac('sha1', key).update(counter).digest();
  return String((h.readUInt32BE(h[19] & 15) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}

test('two-step sign-in is set up by QR code and then asked for at login', async ({ browser }) => {
  test.setTimeout(150_000);
  await flushRateLimits();
  const api = await request.newContext({ baseURL: BASE });
  const u = await createUser(api, 'twostep');
  const ctx = await loginContext(browser, u);
  const page = await ctx.newPage();
  await page.goto(`${BASE}/account/security`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Set up with QR code' }).click();
  await page.locator('#mfa-password').fill(u.password);
  await page.getByRole('button', { name: 'Show QR code' }).click();
  await expect(page.getByRole('img', { name: /QR code/ }).locator('canvas')).toBeVisible({ timeout: 30_000 });
  const secret = await page.locator('code').first().innerText();
  await page.locator('#mfa-verify-code').fill(totp(secret));
  await page.getByRole('button', { name: 'Verify and enable' }).click();
  await expect(page.getByRole('button', { name: 'Disable MFA' })).toBeVisible({ timeout: 30_000 });
  if (process.env.KEEP_2FA) (await import('node:fs')).writeFileSync(process.env.KEEP_2FA, JSON.stringify({ email: u.email, password: u.password, secret }));

  const fresh = await browser.newContext({ extraHTTPHeaders: { 'x-real-ip': fakeIp() } });
  const p2 = await fresh.newPage();
  await p2.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
  await p2.locator('input[type=email]').fill(u.email);
  await p2.locator('input[type=password]').fill(u.password);
  await p2.getByRole('button', { name: 'Sign in', exact: true }).click();
  await p2.waitForURL('**/login/2fa', { timeout: 60_000 });
  await p2.locator('input').first().fill(totp(secret));
  await p2.getByLabel(/Trust this device/).check();
  await p2.locator('form button[type=submit]').first().click();
  await p2.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 60_000 });

  // A trusted device is not asked again, until the member says to forget trusted devices.
  const signInAgain = async () => {
    await fresh.clearCookies({ name: /session/ });
    await p2.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
    await p2.locator('input[type=email]').fill(u.email);
    await p2.locator('input[type=password]').fill(u.password);
    await p2.getByRole('button', { name: 'Sign in', exact: true }).click();
    await p2.waitForURL((url) => url.pathname !== '/login', { timeout: 60_000 });
    return new URL(p2.url()).pathname;
  };
  await flushRateLimits();
  expect(await signInAgain()).not.toBe('/login/2fa');
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Forget trusted devices' }).click();
  await expect(page.getByText('Every device will ask for the code again.')).toBeVisible();
  await flushRateLimits();
  expect(await signInAgain()).toBe('/login/2fa');
  await ctx.close();
  await fresh.close();
});
