import { test, expect, request as pwRequest, type APIRequestContext, type Browser } from '@playwright/test';
import { BASE, createUser, flushRateLimits, loginContext, sql, uniq, type TestUser } from './helpers';

// Owner rule, 23 Dec 2026: registered members' details are visible to admins only. The public site lists nobody.
const NAME = `Zyxprivate ${uniq('member')}`;
const JOB = `Zyxoccupation ${uniq('job')}`;
const handle = `zyx${Date.now().toString(36)}`; // at most 20 characters
let owner: TestUser;
let other: TestUser;
let admin: TestUser;
let id = '';

test.beforeAll(async () => {
  await flushRateLimits();
  const api = await pwRequest.newContext();
  owner = await createUser(api, 'priv-owner');
  other = await createUser(api, 'priv-other');
  admin = await createUser(api, 'priv-admin', 'admin');
  // every "show me" switch on, so only the new rule can hide this person
  const [m] = await sql`
    insert into members (user_id, name, occupation, email, phone, profile_handle, show_on_directory, is_publicly_visible, profile_visibility, is_featured)
    select id, ${NAME}, ${JOB}, email, '+971509998877', ${handle}, true, true, 'public', true from "user" where email = ${owner.email}
    on conflict (user_id) do update set name = excluded.name, occupation = excluded.occupation, phone = excluded.phone, profile_handle = excluded.profile_handle,
      show_on_directory = true, is_publicly_visible = true, profile_visibility = 'public', is_featured = true
    returning id`;
  id = m.id as string;
  await sql`insert into achievement_milestones (member_id, title, is_featured, type, achievement_date) values (${id}, 'Zyx award', true, 'profile_complete', now())`;
});

const leaks = (body: string) => [NAME, JOB, '509998877', owner.email].filter((v) => body.includes(v));
const query = (path: string, input: unknown) => `${BASE}/api/trpc/${path}?input=${encodeURIComponent(JSON.stringify({ json: input }))}`;

const PAGES = () => [
  '/', '/?ui=v2', '/community', '/about', '/directory', '/directory/search', '/leaderboard/trust', '/membership', `/search?q=${encodeURIComponent(NAME)}`,
  `/directory/${id}`, `/directory/${id}/timeline`, `/directory/${id}/achievements`, `/${handle}`, `/users/${handle}`, '/sitemap.xml', '/sitemaps/profiles.xml',
];
const CALLS = () => [
  query('members.list', { page: 1, search: NAME }),
  query('members.advancedSearch', { page: 1 }),
  query('members.getById', { id }),
  query('members.getByHandle', { handle }),
  query('members.findSimilarProfiles', { memberId: id }),
  query('members.getTrustLeaderboard', {}),
  query('members.getTrustScore', { memberId: id }),
  query('members.getProfileSkills', { memberId: id }),
  query('members.getAchievements', { memberId: id }),
  query('profile.getSocialLinks', { memberId: id }),
  query('profile.getTimeline', { memberId: id }),
  query('profile.getBadges', { memberId: id }),
  query('search.suggest', { query: NAME.slice(0, 20) }),
  query('discovery.getPopularProfiles', { type: 'members', limit: 20 }),
  query('feed.getRecentActivity', undefined),
  query('feed.getFeaturedAchievements', undefined),
];

async function scan(api: APIRequestContext) {
  const found: string[] = [];
  for (const u of [...PAGES().map((p) => BASE + p), ...CALLS()]) {
    const body = await (await api.get(u)).text();
    // a search page may repeat what the visitor typed, so look for the other details there
    const hits = leaks(body).filter((v) => !(u.includes('/search?q=') && v === NAME));
    if (hits.length || (!u.includes('/search?q=') && body.includes(id) && !u.includes(id))) found.push(`${u.replace(BASE, '').slice(0, 90)} -> ${hits.join(', ') || 'member id'}`);
  }
  return found;
}
const as = async (browser: Browser, u: TestUser) => (await loginContext(browser, u)).request;

test.describe('members-private', () => {
  test.setTimeout(240_000);
  test('members-private :: a visitor finds no member anywhere', async () => {
    expect(await scan(await pwRequest.newContext())).toEqual([]);
  });
  test('members-private :: another signed-in member finds no member anywhere', async ({ browser }) => {
    expect(await scan(await as(browser, other))).toEqual([]);
  });
  test('members-private :: a member still sees their own profile, and an admin sees it too', async ({ browser }) => {
    for (const u of [owner, admin]) {
      const r = await (await as(browser, u)).get(query('members.getById', { id }));
      expect(r.status(), u.email).toBe(200);
      expect(await r.text()).toContain(NAME);
    }
    expect((await (await as(browser, owner)).get(`${BASE}/directory/${id}`)).status()).toBe(200);
  });
});
