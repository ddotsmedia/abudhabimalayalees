import { test, expect, request, type APIRequestContext } from '@playwright/test';
import fs from 'node:fs';
import { BASE, CAPTCHA_OK, fakeIp, flushRateLimits, sql, uniq } from './helpers';
import { trpc } from './trpc';

// A file address sent by a person must never make the server read, fetch or delete something that is not theirs.
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
test.beforeEach(flushRateLimits);

async function join(image?: string): Promise<{ c: APIRequestContext; id: string }> {
  const c = await request.newContext({ baseURL: BASE, extraHTTPHeaders: { origin: BASE, 'x-real-ip': fakeIp(), 'x-captcha-response': CAPTCHA_OK } });
  const r = await c.post('/api/auth/sign-up/email', { data: { name: 'Upload Safety', email: uniq('upl') + '@example.com', password: 'Audit-Pass-12345!', ...(image ? { image } : {}) } });
  expect(r.ok()).toBe(true);
  return { c, id: (await r.json()).user.id };
}

test('a photo address sent with sign-up is dropped, and a bad saved one is never read', async () => {
  const bad = '/uploads/' + '../'.repeat(12) + 'etc/hostname';
  const { c, id } = await join(bad);
  const [u] = await sql`select image from "user" where id = ${id}`;
  expect(u.image).toBeNull();
  await c.post('/api/auth/update-user', { data: { image: bad } });
  const [u2] = await sql`select image from "user" where id = ${id}`;
  expect(u2.image).toBeNull();

  // As if it had been saved before the fix.
  for (const photo of [bad, 'http://127.0.0.1:3100/api/health']) {
    await sql`insert into members (user_id, name, photo) values (${id}, 'Upload Safety', ${photo}) on conflict (user_id) do update set photo = excluded.photo`;
    const out = await trpc(c, 'profile.exportProfile', { format: 'vcard' }, { query: true });
    expect(out.ok, out.message).toBe(true);
    expect(JSON.stringify(out.data)).not.toContain('PHOTO');
  }
});

test("replacing a photo or video never removes someone else's file", async () => {
  fs.mkdirSync('public/uploads/gallery', { recursive: true });
  const victim = `public/uploads/gallery/${uniq('victim').replace(/\s/g, '')}.txt`;
  fs.writeFileSync(victim, 'x');
  const { c, id } = await join();
  await sql`insert into members (user_id, name, photo) values (${id}, 'Upload Safety', ${victim.replace('public', '')}) on conflict (user_id) do update set photo = excluded.photo`;
  const up = await trpc(c, 'members.updateCompleteProfile', { photo: { filename: 'a.png', contentType: 'image/png', dataBase64: PNG }, photoAltText: 'me' });
  expect(up.ok, up.message).toBe(true);
  expect(fs.existsSync(victim)).toBe(true);
  fs.rmSync(victim);

  // A video address is accepted only from the person who uploaded it.
  const file = { name: 'v.mp4', mimeType: 'video/mp4', buffer: Buffer.from('fake video') };
  const { url } = (await (await c.post('/api/members/upload-video-intro', { multipart: { video: file } })).json()) as { url: string };
  const { c: other } = await join();
  expect((await trpc(other, 'members.uploadVideoIntro', { videoUrl: url, durationSeconds: 5 })).ok).toBe(false);
  const mine = await trpc(c, 'members.uploadVideoIntro', { videoUrl: url, durationSeconds: 5 });
  expect(mine.ok, mine.message).toBe(true);
  expect((await trpc(c, 'members.uploadVideoIntro', { videoUrl: url, durationSeconds: 6 })).ok).toBe(true);
  expect(fs.existsSync('public' + url)).toBe(true);
});

test('the group form finishes by itself when the site restarts for a moment', async ({ page }) => {
  test.setTimeout(120_000);
  let failures = 0;
  await page.route('**/api/trpc/admGroupRegistrations.create**', (route) => (failures++ < 2 ? (failures === 1 ? route.abort() : route.fulfill({ status: 502, contentType: 'text/html', body: '<html>Bad gateway</html>' })) : route.continue()));
  await page.goto(`${BASE}/adm-group-registration`, { waitUntil: 'networkidle' });
  const inputs = page.locator('form input:not([type=checkbox])');
  const values = [uniq('Restart Person'), `050${Math.floor(1_000_000 + Math.random() * 8_999_999)}`, 'Musaffah', 'India', 'Kerala', 'Kollam', 'Nurse'];
  for (let i = 0; i < (await inputs.count()); i++) await inputs.nth(i).fill(values[i]);
  await page.getByRole('checkbox').check();
  await page.locator('form button[type=submit]').click();
  await expect(page.getByTestId('member-number')).toBeVisible({ timeout: 40_000 });
  expect(failures).toBeGreaterThanOrEqual(3);
});
