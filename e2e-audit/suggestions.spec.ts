import { test, expect, request } from '@playwright/test';
import { BASE, createUser, loginContext, sql, uniq, hasHorizontalOverflow, unlabeledControls } from './helpers';

test('a member sends a suggestion and only an admin can read it', async ({ page, browser }) => {
  test.setTimeout(240_000);
  const api = await request.newContext({ baseURL: BASE });
  const [member, other, boss] = [await createUser(api, 'idea'), await createUser(api, 'peek'), await createUser(api, 'ideaboss', 'admin')];
  const text = uniq('Please add a blood donor list');
  try {
    await page.goto(`${BASE}/suggestions`, { waitUntil: 'networkidle' });
    await expect(page.getByRole('link', { name: 'Log in' }).last()).toBeVisible();

    const m = await loginContext(browser, member, { width: 360, height: 800 });
    const form = await m.newPage();
    await form.goto(`${BASE}/suggestions`, { waitUntil: 'networkidle' });
    await form.locator('#suggestion-about').selectOption('whatsapp');
    await form.locator('#suggestion-message').fill(text);
    await form.getByRole('button', { name: 'Send suggestion' }).click();
    await expect(form.getByRole('status').filter({ hasText: 'Thank you' })).toBeVisible();
    expect(await hasHorizontalOverflow(form)).toBe(false);
    expect(await unlabeledControls(form)).toEqual([]);
    await expect(form.getByText(text)).toHaveCount(0);
    await m.close();

    // Another member can neither open the admin page nor call the list.
    const o = await loginContext(browser, other);
    const res = await (await o.newPage()).request.get(`${BASE}/api/trpc/suggestions.list?input=${encodeURIComponent(JSON.stringify({ json: { status: 'new' } }))}`);
    expect(res.status()).toBe(403);
    expect(await res.text()).not.toContain(text);
    await o.close();

    const b = await loginContext(browser, boss);
    const admin = await b.newPage();
    await admin.goto(`${BASE}/admin/suggestions`, { waitUntil: 'networkidle' });
    const row = admin.getByTestId('suggestion').filter({ hasText: text });
    await expect(row).toContainText('WhatsApp group');
    await row.getByRole('button', { name: 'Mark done' }).click();
    await expect(row).toHaveCount(0);
    await admin.getByRole('button', { name: 'Done', exact: true }).click();
    await row.getByRole('button', { name: 'Delete' }).click();
    await row.getByRole('button', { name: 'Yes, delete' }).click();
    await expect(row).toHaveCount(0);
    await b.close();
  } finally {
    await sql`delete from suggestions where message = ${text}`;
  }
});
