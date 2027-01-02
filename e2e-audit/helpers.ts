import fs from 'node:fs';
import postgres from 'postgres';
import Redis from 'ioredis';
import { expect, request as pwRequest, type APIRequestContext, type Browser, type BrowserContext, type Page } from '@playwright/test';

/** A UAE mobile number nobody else in the tests uses, as 05xxxxxxxx. */
export const uniqMobile = () => `05${'024568'[Math.floor(Math.random() * 6)]}${String(Math.floor(Math.random() * 1e7)).padStart(7, '0')}`;
export const BASE = process.env.AUDIT_BASE_URL ?? 'http://localhost:3100';
if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) throw new Error('audit helpers refuse a non-local base URL');
if (!/localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL ?? '')) throw new Error('audit helpers refuse a non-local DATABASE_URL');

export const sql = postgres(process.env.DATABASE_URL as string, { max: 2 });
export const redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379');
export const CAPTCHA_OK = '10000000-aaaa-bbbb-cccc-000000000001'; // hCaptcha documented test token (passes with the test secret)
export const PASSWORD = 'Audit-Pass-12345!';
export const uniq = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Fresh fake client IP so per-IP rate limits never leak between tests. */
export const fakeIp = () => `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;

export async function flushRateLimits() {
  const keys = await redis.keys('*');
  if (keys.length) await redis.del(...keys);
}

export type TestUser = { id: string; email: string; password: string; name: string };

/** Creates an account through the real Better Auth endpoint (captcha test mode) and returns it. */
export async function createUser(_shared: APIRequestContext, tag: string, role: 'user' | 'admin' = 'user'): Promise<TestUser> {
  const email = `${uniq(tag)}@example.com`;
  const name = `Audit ${tag}`;
  // own throwaway context: the sign-up response sets a session cookie, which must not leak into the shared anonymous client
  const request = await pwRequest.newContext();
  const res = await request.post(`${BASE}/api/auth/sign-up/email`, {
    headers: { origin: BASE, 'x-captcha-response': CAPTCHA_OK, ...ipHeaders() },
    data: { email, password: PASSWORD, name },
  });
  expect(res.ok(), `sign-up failed: ${res.status()} ${await res.text()}`).toBeTruthy();
  await request.dispose();
  const [u] = await sql`select id from "user" where email = ${email}`;
  if (role === 'admin') await sql`update "user" set role = 'admin' where id = ${u.id}`;
  return { id: u.id, email, password: PASSWORD, name };
}

const sessions = new Map<string, Awaited<ReturnType<BrowserContext['cookies']>>>();
const ipHeaders = () => { const ip = fakeIp(); return { 'x-real-ip': ip, 'x-forwarded-for': ip }; };

/** A browser context already signed in as `u` (one real sign-in per user, then the session cookies are reused). */
export async function loginContext(browser: Browser, u: TestUser, viewport = { width: 1440, height: 900 }): Promise<BrowserContext> {
  const ctx = await browser.newContext({ baseURL: BASE, viewport, extraHTTPHeaders: ipHeaders() });
  const cached = sessions.get(u.id);
  if (cached) { await ctx.addCookies(cached); return ctx; }
  const res = await ctx.request.post(`${BASE}/api/auth/sign-in/email`, { headers: { origin: BASE, ...ipHeaders() }, data: { email: u.email, password: u.password } });
  expect(res.ok(), `sign-in failed: ${res.status()}`).toBeTruthy();
  sessions.set(u.id, await ctx.cookies());
  return ctx;
}

export const appLog = () => (process.env.APP_LOG && fs.existsSync(process.env.APP_LOG) ? fs.readFileSync(process.env.APP_LOG, 'utf8') : '');

/** Every visible form control has an accessible label. Returns the unlabeled ones. */
export async function unlabeledControls(page: Page) {
  return page.evaluate(() => {
    const bad: string[] = [];
    document.querySelectorAll('input:not([type=hidden]):not([type=submit]):not([type=button]), select, textarea, [role=combobox]').forEach((el) => {
      const e = el as HTMLInputElement;
      // A choice box keeps a helper input for the browser only; the box people use is the [role=combobox] button, checked here too.
      if (e.getAttribute('aria-hidden') === 'true') return;
      if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') return;
      const labelled = e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || (e.id && document.querySelector(`label[for="${e.id}"]`)) || e.closest('label');
      if (!labelled) bad.push(`${e.tagName.toLowerCase()}[name=${e.getAttribute('name') ?? ''}][type=${e.getAttribute('type') ?? ''}]`);
    });
    return bad;
  });
}

export const hasHorizontalOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

/** Strings every flow must reject or neutralise. */
export const BAD_INPUTS = {
  script: '<script>alert(1)</script>',
  img: '<img src=x onerror=alert(1)>',
  long: 'x'.repeat(6000),
};
export const PHONES = { ok: ['0501234567', '+971501234567', '00971501234567', '050 123 4567'], bad: ['12345', '+971 1 234 5678', 'abcdefghij', '0201234567'] };
