import { expect, request as pwRequest, test } from '@playwright/test';
import { createUser, flushRateLimits, hasHorizontalOverflow, loginContext, sql, uniq, unlabeledControls } from './helpers';

test('post with WhatsApp number, filter, apply with profile, report, mark filled, alerts', async ({ browser }) => {
  test.setTimeout(420_000);
  await flushRateLimits();
  const api = await pwRequest.newContext();
  const [boss, seeker, admin] = await Promise.all([createUser(api, 'boss'), createUser(api, 'seeker'), createUser(api, 'jobadmin', 'admin')]);
  const tag = uniq('job');
  const phone = { width: 360, height: 740 };
  const bossCtx = await loginContext(browser, boss, phone);
  const seekerCtx = await loginContext(browser, seeker, phone);

  // Post: default is WhatsApp or call, with a preview before sending.
  const b = await bossCtx.newPage();
  await b.goto('/jobs/new');
  await expect(async () => {
    await b.getByLabel('Job title').fill(`Accountant ${tag}`);
    await expect(b.getByLabel('Job title')).toHaveValue(`Accountant ${tag}`);
  }).toPass({ timeout: 90_000 });
  await b.getByLabel('Company').fill('Audit Co');
  await b.getByLabel('Industry').selectOption('Finance & Accounting');
  await b.getByLabel('Job description').fill('Keep the books for a small trading company.');
  await b.getByLabel('WhatsApp / mobile number').fill('050 123 4567');
  expect(await unlabeledControls(b)).toEqual([]);
  await b.getByRole('button', { name: 'Preview' }).click();
  await expect(b.getByRole('region', { name: 'Preview' })).toContainText('+971501234567');
  expect(await hasHorizontalOverflow(b)).toBe(false);
  await b.getByRole('button', { name: 'Send for approval' }).click();
  await b.waitForURL(/\/jobs\/[0-9a-f-]{36}$/);
  const id = b.url().split('/').pop()!;
  const [row] = await sql`select apply_method, apply_phone, expires_at from jobs where id = ${id}`;
  expect(row.apply_method).toBe('phone');
  expect(row.apply_phone).toBe('+971501234567');
  expect(row.expires_at).toBeTruthy();
  await sql`update jobs set status = 'published' where id = ${id}`;

  // Visitors do not get the number; members do.
  const anon = await (await browser.newContext({ viewport: phone })).newPage();
  await anon.goto(`/jobs/${id}`);
  await expect(anon.getByRole('link', { name: 'Sign in to get the number' }).or(anon.getByRole('button', { name: 'Sign in to get the number' }))).toBeVisible();
  expect(await anon.content()).not.toContain('971501234567');
  await anon.goto(`/jobs?search=${tag}&level=senior&setting=onsite&days=7`);
  await expect(anon.getByRole('heading', { name: `Accountant ${tag}` })).toBeVisible();
  expect(await hasHorizontalOverflow(anon)).toBe(false);
  await anon.screenshot({ path: '/tmp/shots/jobs-list.png', fullPage: true });
  await anon.goto(`/jobs?search=${tag}&pay=2000`);
  await expect(anon.getByRole('heading', { name: 'No jobs match your search' })).toBeVisible();

  const s = await seekerCtx.newPage();
  await s.goto(`/jobs/${id}`);
  await expect(s.getByRole('link', { name: 'Apply on WhatsApp' }).or(s.getByRole('button', { name: 'Apply on WhatsApp' }))).toBeVisible();
  await expect(s.getByRole('link', { name: 'Share on WhatsApp' })).toBeVisible();
  await expect(s.getByRole('button', { name: 'Save bookmark' })).toBeVisible();
  // The save button must sit beside Share, not on top of it.
  const share = (await s.getByRole('button', { name: /^share$/i }).boundingBox())!;
  const save = (await s.getByRole('button', { name: 'Save bookmark' }).boundingBox())!;
  expect(save.x >= share.x + share.width || save.y >= share.y + share.height || share.y >= save.y + save.height).toBe(true);

  // Apply through this site with a network profile.
  await sql`update jobs set apply_method = 'internal' where id = ${id}`;
  await s.reload();
  await expect(s.getByRole('link', { name: 'Create my profile' })).toBeVisible();
  await sql`insert into network_profiles (user_id, display_name, job_title, industry, area, experience, status, approved_at) values (${seeker.id}, ${'Seeker ' + tag}, 'Accountant', 'Finance & Accounting', 'Mussafah', '4 to 10 years', 'approved', now())`;
  await s.reload();
  const send = s.getByRole('button', { name: 'Apply with my profile' });
  await expect(async () => {
    await s.getByRole('checkbox', { name: /Send the employer/ }).check();
    await expect(send).toBeEnabled();
  }).toPass({ timeout: 90_000 });
  await send.click();
  await expect(s.getByText('You have applied.')).toBeVisible();
  await s.screenshot({ path: '/tmp/shots/jobs-detail.png', fullPage: true });
  await b.goto(`/jobs/${id}/applicants`);
  await expect(b.getByTestId('applicant')).toContainText(`Seeker ${tag}`);
  const other = await s.goto(`/jobs/${id}/applicants`);
  expect(other?.status()).toBe(404);

  // Alert on the member's page.
  await s.goto('/dashboard');
  await expect(async () => {
    await s.getByLabel('Line of work').selectOption('Finance & Accounting');
    await s.getByRole('button', { name: /Turn on alert|Change alert/ }).click();
    await expect(s.getByTestId('alert-match').filter({ hasText: tag })).toBeVisible({ timeout: 3000 });
  }).toPass({ timeout: 90_000 });

  // Report, then the admin keeps the job.
  await s.goto(`/jobs/${id}`);
  await s.getByRole('button', { name: 'Report this job' }).click();
  await s.getByLabel('What is wrong with this job?').fill('They asked me to pay a fee');
  await s.getByRole('button', { name: 'Send report' }).click();
  await expect(s.getByText('Our team will check this job.')).toBeVisible();
  const a = await (await loginContext(browser, admin)).newPage();
  await a.goto('/admin/approvals');
  const report = a.getByTestId('approval').filter({ hasText: tag });
  await report.getByRole('button', { name: 'Keep the job' }).click();
  await expect(report).toHaveCount(0);

  // Position filled takes it off the board.
  await b.goto('/dashboard/more');
  b.on('dialog', (d) => d.accept());
  await expect(async () => {
    await b.getByRole('button', { name: 'My Job Posts' }).click();
    await expect(b.getByRole('button', { name: 'Position filled' })).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 90_000 });
  await b.getByRole('button', { name: 'Position filled' }).click();
  await expect.poll(async () => (await sql`select status from jobs where id = ${id}`)[0].status).toBe('closed');
  await anon.goto(`/jobs?search=${tag}`);
  await expect(anon.getByRole('heading', { name: `Accountant ${tag}` })).toHaveCount(0);
});

test('quick start: paste a message, ready-made job, draft', async ({ browser }) => {
  test.setTimeout(240_000);
  await flushRateLimits();
  const api = await pwRequest.newContext();
  const poster = await createUser(api, 'quickposter');
  const page = await (await loginContext(browser, poster, { width: 360, height: 740 })).newPage();
  await page.goto('/jobs/new');
  const box = page.getByLabel('Paste your WhatsApp job message');
  await expect(async () => {
    await box.fill('Driver required\nCompany: Al Noor Trading LLC\nLocation: Mussafah\nSalary AED 2500 - 3000\nVisa, accommodation\nPay visa fee\nCall 050 123 4567');
    await page.getByRole('button', { name: 'Fill the form for me' }).click();
    await expect(page.getByLabel('Job title')).toHaveValue('Driver', { timeout: 2000 });
  }).toPass({ timeout: 90_000 });
  await expect(page.getByLabel('Company')).toHaveValue('Al Noor Trading LLC');
  await expect(page.getByLabel('WhatsApp / mobile number')).toHaveValue('+971501234567');
  await expect(page.getByLabel('Job description')).not.toContainText('4567');
  await expect(page.getByRole('alert').filter({ hasText: 'mentions a fee' })).toBeVisible();

  await page.getByRole('button', { name: 'Nurse', exact: true }).click();
  await expect(page.getByLabel('Job description')).toContainText('Department of Health');
  await expect(page.getByRole('group', { name: 'Advert check' })).toBeVisible();
  expect(await unlabeledControls(page)).toEqual([]);
  expect(await hasHorizontalOverflow(page)).toBe(false);
  await page.screenshot({ path: '/tmp/shots/job-helpers-phone.png', fullPage: true });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.screenshot({ path: '/tmp/shots/job-helpers-desktop.png', fullPage: true });

  await page.getByRole('button', { name: 'Save draft' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Open draft' }).click();
  await expect(page.getByLabel('Job title')).toHaveValue('Staff Nurse');
});

test('an admin posts a job from the admin panel and it is published at once', async ({ browser }) => {
  test.setTimeout(240_000);
  await flushRateLimits();
  const api = await pwRequest.newContext();
  const admin = await createUser(api, 'postadmin', 'admin');
  const tag = uniq('adminjob');
  const page = await (await loginContext(browser, admin)).newPage();
  await page.goto('/admin/jobs');
  await expect(async () => {
    await page.getByRole('link', { name: 'Post a job' }).click();
    await page.waitForURL(/\/jobs\/new$/, { timeout: 5000 });
  }).toPass({ timeout: 90_000 });
  await expect(async () => {
    await page.getByLabel('Job title').fill(`Cook ${tag}`);
    await expect(page.getByLabel('Job title')).toHaveValue(`Cook ${tag}`);
  }).toPass({ timeout: 90_000 });
  await page.getByLabel('Company').fill('Angadi');
  await page.getByLabel('Job description').fill('Cook Kerala food in a busy restaurant.');
  await page.getByLabel('WhatsApp / mobile number').fill('050 123 4567');
  await page.getByRole('button', { name: 'Preview' }).click();
  await page.getByRole('button', { name: 'Publish job' }).click();
  await page.waitForURL(/\/jobs\/[0-9a-f-]{36}$/);
  await expect(page.getByRole('link', { name: 'Share on WhatsApp' })).toBeVisible();
  const [row] = await sql`select status from jobs where id = ${page.url().split('/').pop()!}`;
  expect(row.status).toBe('published');
});
