import { test, expect, request } from '@playwright/test';
import { BASE, createUser, hasHorizontalOverflow, loginContext, sql, uniq } from './helpers';

// The page selector: first, previous, numbers, next, last and "Go to page".
const TAG = uniq('Pager');
test.afterAll(async () => { await sql`delete from jobs where title like ${TAG + '%'}`; await sql`delete from adm_group_registrations where full_name like ${TAG + '%'}`; });

test('visitors go straight to any page of the jobs list, and the search stays', async ({ page, browser }) => {
  const poster = await createUser(await request.newContext({ baseURL: BASE }), 'pager');
  await sql`insert into jobs (poster_id, title, company, description, created_at) select ${poster.id}, ${TAG} || ' ' || lpad(i::text, 3, '0'), 'Pager Co', 'A test job for the page selector.', now() - make_interval(secs => i) from generate_series(1, 85) i`;
  await page.setViewportSize({ width: 1280, height: 800 });
  const url = `${BASE}/jobs?search=${encodeURIComponent(TAG)}`;
  await page.goto(url, { waitUntil: 'networkidle' });
  const nav = page.getByRole('navigation', { name: 'Pages', exact: true });
  await expect(nav.locator('[aria-current=page]')).toHaveText('1');
  await expect(nav.getByRole('link', { name: 'Previous page' })).toHaveCount(0);
  await nav.getByRole('link', { name: 'Page 3', exact: true }).click();
  await expect(page.getByText(`${TAG} 021`)).toBeVisible();
  await nav.getByRole('link', { name: 'Last page' }).click();
  await expect(page.getByText(`${TAG} 085`)).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Next page' })).toHaveCount(0);
  await nav.getByLabel(/Go to page/).fill('5');
  await nav.getByRole('button', { name: 'Go' }).click();
  await expect(page.getByText(`${TAG} 041`)).toBeVisible();
  expect(new URL(page.url()).searchParams.get('search')).toBe(TAG);

  const plain = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 800 } });
  const p = await plain.newPage();
  await p.goto(url);
  expect(await hasHorizontalOverflow(p)).toBe(false);
  await p.getByLabel(/Go to page/).fill('2');
  await p.getByRole('button', { name: 'Go' }).click();
  await expect(p.getByText(`${TAG} 011`)).toBeVisible();
  await plain.close();
});

test('admins jump between pages of registrations and choose how many people to see', async ({ browser }) => {
  test.setTimeout(90_000);
  await sql`insert into adm_group_registrations (full_name, whatsapp_number, uae_location, kerala_location, profession, submitted_at) select ${TAG} || ' ' || lpad(i::text, 3, '0'), '+97158' || lpad((3000000 + i)::text, 7, '0'), 'Musaffah', 'Kollam', 'Nurse', localtimestamp - make_interval(secs => i) from generate_series(1, 320) i on conflict do nothing`;
  const boss = await loginContext(browser, await createUser(await request.newContext({ baseURL: BASE }), 'pagerboss', 'admin'), { width: 390, height: 844 });
  const page = await boss.newPage();
  await page.goto(BASE + '/admin/adm-group-registrations', { waitUntil: 'networkidle' });
  await page.getByRole('searchbox').or(page.getByPlaceholder(/Search/)).first().fill(TAG);
  const nav = page.getByRole('navigation', { name: 'Pages', exact: true });
  await expect(nav).toContainText('Page 1 of 7');
  expect(await hasHorizontalOverflow(page)).toBe(false);
  await expect(page.getByText('1 to 50 of 320')).toBeVisible();
  await nav.getByLabel(/Go to page/).fill('4');
  await nav.getByRole('button', { name: 'Go' }).click();
  await expect(nav).toContainText('Page 4 of 7');
  await expect(page.getByText('151 to 200 of 320')).toBeVisible();
  await nav.getByRole('button', { name: 'Last page' }).click();
  await expect(page.getByText('301 to 320 of 320')).toBeVisible();
  await page.getByLabel('People on a page').selectOption('100');
  await expect(nav).toContainText('Page 1 of 4');
  await expect(page.getByText('1 to 100 of 320')).toBeVisible();
  await boss.close();
});
