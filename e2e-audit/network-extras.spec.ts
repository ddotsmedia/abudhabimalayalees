import { test, expect, request } from '@playwright/test';
import { Queue } from 'bullmq';
import { appLog, BASE, createUser, flushRateLimits, hasHorizontalOverflow, loginContext, sql, unlabeledControls, type TestUser } from './helpers';
import { trpc } from './trpc';

test.beforeEach(flushRateLimits);

const PDF = Buffer.from('%PDF-1.4\n%sample\n').toString('base64');
const seed = async (u: TestUser, name: string, mentor = false) => {
  const [row] = await sql`insert into network_profiles (user_id, display_name, job_title, industry, area, experience, district, help_mentoring, help_referral, weekly_email, visible, status, approved_at)
    values (${u.id}, ${name}, 'Accountant', 'Finance & Accounting', 'Mussafah', '4 to 10 years', 'Thrissur', ${mentor}, true, true, true, 'approved', now()) returning id`;
  return row.id as string;
};

test('mentors, help board, recommendations, CV, meetups, block, weekly email', async ({ browser }) => {
  test.setTimeout(300_000);
  const api = await request.newContext({ baseURL: BASE });
  const [a, b, boss] = [await createUser(api, 'exta'), await createUser(api, 'extb'), await createUser(api, 'extboss', 'admin')];
  await seed(a, 'Extra Member A');
  const bid = await seed(b, 'Extra Mentor B', true);
  const size = { width: 360, height: 800 };
  const [ac, bc, adm] = [await loginContext(browser, a, size), await loginContext(browser, b, size), await loginContext(browser, boss)];
  const [me, other, admin] = [await ac.newPage(), await bc.newPage(), await adm.newPage()];
  const ok = async (path: string, p = me) => {
    await p.goto(BASE + path, { waitUntil: 'networkidle' });
    expect(await hasHorizontalOverflow(p), path).toBe(false);
    expect(await unlabeledControls(p), path).toEqual([]);
  };
  const approve = async (text: string) => {
    await admin.goto(BASE + '/admin/approvals', { waitUntil: 'networkidle' });
    const card = admin.getByTestId('approval').filter({ hasText: text });
    await card.getByRole('button', { name: 'Approve' }).click();
    await expect(card).toHaveCount(0);
  };

  await ok('/network');
  await expect(me.getByTestId('suggestion').filter({ hasText: 'Extra Mentor B' })).toBeVisible();
  await expect(me.getByRole('link', { name: 'Invite a colleague on WhatsApp' })).toBeVisible();

  await ok('/network/mentors');
  await me.getByTestId('mentor').filter({ hasText: 'Extra Mentor B' }).getByRole('button', { name: 'Request guidance' }).click();
  await expect(me.getByText('Request sent', { exact: true })).toBeVisible();
  await ok('/network/connections', other);
  await expect(other.getByText('Asks for your guidance')).toBeVisible();
  await other.getByRole('button', { name: 'Accept' }).click();
  await expect(other.getByRole('heading', { name: 'Connected' })).toBeVisible();

  // Help board: hidden until approved.
  await ok('/network/help');
  await me.getByLabel('What help do you need?').fill('Need a CV review please');
  await me.getByRole('button', { name: 'Send for approval' }).first().click();
  await expect(me.getByTestId('help-post')).toContainText('Waiting for our check');
  await ok('/network/help', other);
  await expect(other.getByTestId('help-post')).toHaveCount(0);
  await approve('Need a CV review please');
  await ok('/network/help', other);
  const post = other.getByTestId('help-post').filter({ hasText: 'Need a CV review please' }).first();
  await post.getByRole('button', { name: 'Answer' }).click();
  await post.getByRole('textbox', { name: 'Answer' }).fill('Happy to look at it');
  await post.getByRole('button', { name: 'Send for approval' }).click();
  await expect(post.getByText('Waiting for our check')).toBeVisible();
  await approve('Happy to look at it');
  await ok('/network/help');
  await expect(me.getByText('Happy to look at it')).toBeVisible();

  // Recommendation between connected members, after approval.
  await ok(`/network/${bid}`);
  await me.getByRole('button', { name: 'Write a recommendation' }).click();
  await me.getByLabel('Write a recommendation').fill('A patient and clear mentor.');
  await me.getByRole('button', { name: 'Send for approval' }).click();
  await expect(me.getByTestId('recommendation')).toContainText('Waiting for our check');
  await approve('A patient and clear mentor.');
  await ok(`/network/${bid}`, other);
  await expect(other.getByTestId('recommendation')).toContainText('A patient and clear mentor.');
  await expect(other.getByText(/1 member viewed/)).toHaveCount(0);
  await ok('/network/profile', other);
  await expect(other.getByText('1 member viewed your profile this week.')).toBeVisible();

  // CV: PDF only, for the owner and connections.
  expect((await trpc(bc, 'network.cv', { data: Buffer.from('not a pdf').toString('base64') })).ok).toBe(false);
  expect((await trpc(bc, 'network.cv', { data: PDF })).ok).toBe(true);
  expect((await ac.request.get(`${BASE}/api/network/cv/${bid}`)).status()).toBe(200);
  expect((await api.get(`/api/network/cv/${bid}`)).status()).toBe(404);
  await ok(`/network/${bid}`);
  await expect(me.getByRole('link', { name: 'Download CV' })).toBeVisible();

  // Meetups come from published networking events.
  const title = `Meetup ${Date.now()}`;
  await sql`insert into events (organizer_id, title, slug, description, category, start_date, end_date, status) values (${boss.id}, ${title}, ${`m-${Date.now()}`}, 'Sample', 'networking', now() + interval '3 days', now() + interval '4 days', 'published')`;
  await ok('/network/meetups');
  const meetup = me.getByTestId('meetup').filter({ hasText: title });
  await meetup.getByRole('button', { name: 'I am going' }).click();
  await expect(meetup).toContainText('1 member is going');

  // Weekly email is sent to those who ticked it.
  const queue = new Queue('network-weekly', { connection: { url: process.env.REDIS_URL ?? 'redis://localhost:6379' } });
  await queue.add('network_weekly', {});
  await expect.poll(() => appLog().includes(`Your week on the Professional Network" to ${a.email}`), { timeout: 30_000 }).toBe(true);
  await queue.close();

  // Block: both disappear from each other, and the CV closes. Unblock brings the profile back.
  await ok(`/network/${bid}`);
  me.once('dialog', (d) => d.accept());
  await me.getByRole('button', { name: 'Block this member' }).click();
  await expect(me).toHaveURL(/\/network$/);
  await expect(me.getByTestId('member-card').filter({ hasText: 'Extra Mentor B' })).toHaveCount(0);
  expect((await ac.request.get(`${BASE}/api/network/cv/${bid}`)).status()).toBe(404);
  await ok('/network', other);
  await expect(other.getByTestId('member-card').filter({ hasText: 'Extra Member A' })).toHaveCount(0);
  await ok('/network/connections');
  await me.getByRole('button', { name: 'Unblock Extra Mentor B' }).click();
  await expect(me.getByRole('heading', { name: 'Blocked by you' })).toHaveCount(0);

  await sql`delete from events where title = ${title}`;
  await sql`delete from network_profiles where user_id in (${a.id}, ${b.id})`;
});
