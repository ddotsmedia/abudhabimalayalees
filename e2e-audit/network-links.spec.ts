import { test, expect, request } from '@playwright/test';
import { BASE, createUser, flushRateLimits, hasHorizontalOverflow, loginContext, redis, sql, unlabeledControls, uniqMobile } from './helpers';

test.beforeEach(flushRateLimits);

test('registration fills the network profile, shows the badge and the admin tools', async ({ browser }) => {
  test.setTimeout(300_000);
  const api = await request.newContext({ baseURL: BASE });
  const [u, v, stranger, boss] = [await createUser(api, 'lnka'), await createUser(api, 'lnkb'), await createUser(api, 'lnkc'), await createUser(api, 'lnkboss', 'admin')];
  const phone = `+971${uniqMobile().slice(1)}`;
  const name = `Linked Member ${Date.now().toString(36)}`;
  const [reg] = await sql`insert into adm_group_registrations (user_id, full_name, whatsapp_number, uae_location, kerala_location, profession, status)
    values (${u.id}, ${name}, ${phone}, 'Musaffah shabiya', 'Tirur, Malappuram', 'Accountant', 'completed') returning id`;
  const size = { width: 360, height: 800 };
  const [uc, vc, sc, adm] = [await loginContext(browser, u, size), await loginContext(browser, v, size), await loginContext(browser, stranger, size), await loginContext(browser, boss)];
  const [me, other, third, admin] = [await uc.newPage(), await vc.newPage(), await sc.newPage(), await adm.newPage()];
  const ok = async (path: string, p = me) => {
    await p.goto(BASE + path, { waitUntil: 'networkidle' });
    expect(await hasHorizontalOverflow(p), path).toBe(false);
    expect(await unlabeledControls(p), path).toEqual([]);
  };

  await ok('/dashboard');
  await expect(me.getByText('Create your network profile (optional)')).toBeVisible();

  await ok('/network/profile');
  await expect(me.getByLabel('Name *')).toHaveValue(name);
  await expect(me.getByLabel('Job title *')).toHaveValue('Accountant');
  await expect(me.getByLabel('Area in Abu Dhabi *')).toHaveValue('Mussafah');
  await expect(me.getByLabel('Kerala district')).toHaveValue('Malappuram');
  await expect(me.getByLabel('WhatsApp number')).toHaveValue(phone);
  await me.getByLabel('Industry *').selectOption('Finance & Accounting');
  await me.getByLabel('Years of experience *').selectOption('4 to 10 years');
  await me.getByLabel('Show my profile to other members').check();
  await me.getByLabel(/Registered member/).check();
  await me.getByRole('button', { name: 'Send for approval' }).click();
  await expect(me.getByRole('status').filter({ hasText: 'Waiting for our check' })).toBeVisible();

  await ok('/admin/approvals', admin);
  const card = admin.getByTestId('approval').filter({ hasText: name });
  await expect(card).toContainText(/Group member ADM-\d+ \(approved\)/);
  await card.getByRole('button', { name: 'Approve' }).click();
  await expect(card).toHaveCount(0);

  const [mine] = await sql`select id from network_profiles where user_id = ${u.id}`;
  await sql`insert into network_profiles (user_id, display_name, job_title, industry, area, experience, visible, status, approved_at)
    values (${v.id}, 'Viewer Member', 'Nurse', 'Healthcare', 'Al Ain', '1 to 3 years', true, 'approved', now())`;
  await ok(`/network/${mine.id}`, other);
  await expect(other.getByText('Registered member')).toBeVisible();
  await expect(other.locator('main')).not.toContainText('ADM-');

  // A changed number on the registration can be copied to the profile.
  const next = `+971${uniqMobile().slice(1)}`;
  await sql`update adm_group_registrations set whatsapp_number = ${next} where id = ${reg.id}`;
  await ok('/my-details');
  await me.getByRole('button', { name: 'Use my registration details' }).click();
  await expect(me.getByRole('button', { name: 'Use my registration details' })).toHaveCount(0);
  expect((await sql`select whatsapp, status from network_profiles where id = ${mine.id}`)[0]).toMatchObject({ whatsapp: next, status: 'approved' });

  await ok('/admin/adm-group-registrations', admin);
  await admin.getByRole('searchbox', { name: 'Search' }).fill(name);
  await admin.getByRole('tab', { name: /Approved/ }).click();
  await admin.getByRole('button', { name, exact: true }).click();
  await expect(admin.getByTestId('details')).toContainText('Approved, shown, Accountant');

  await ok('/admin/invites', admin);
  await expect(admin.getByRole('heading', { name: 'Invite list' })).toBeVisible();
  await expect(admin.getByRole('button', { name: 'No network profile' })).toBeVisible();

  // Members only: off by default; when on, a person outside the group cannot create a profile.
  await sql`insert into site_settings (key, category, value) values ('feature_flag:network_members_only', 'feature_flag', 'true') on conflict (key) do update set value = 'true'`;
  await redis.del('site-setting:feature_flag:network_members_only');
  try {
    await ok('/network/profile', third);
    await expect(third.getByText('The network is for registered group members.')).toBeVisible();
  } finally {
    await sql`delete from site_settings where key = 'feature_flag:network_members_only'`;
    await redis.del('site-setting:feature_flag:network_members_only');
  }
  await Promise.all([uc.close(), vc.close(), sc.close(), adm.close()]);
});
