import { ABOUT } from '@/content/about';
import { PAGE_FAQS } from '@/content/page-faqs';
import { INFO_CATEGORIES } from '@/lib/info-categories';
import { getSitemapBusinesses, getSitemapInfo, getSitemapNews, getSiteUrl } from '@/lib/sitemap';
import { getSetting } from '@/lib/settings';
import { SITE_INFO } from '@/lib/site-info';

export const dynamic = 'force-dynamic';

// A plain summary for AI assistants (llmstxt.org). Public pages only: no member details, no counts, nothing unpublished.
export async function GET() {
  const site = getSiteUrl();
  const [businesses, guides, news, email, savedPhone] = await Promise.all([
    getSitemapBusinesses(),
    getSitemapInfo(),
    getSitemapNews(),
    getSetting('site_config:contact_email').catch(() => null),
    getSetting('site_config:contact_phone').catch(() => null),
  ]);
  const phone = savedPhone || SITE_INFO.adminContactPhone;
  const line = (s: string) => s.replace(/[\r\n[\]]+/g, ' ').trim();
  const link = (name: string, path: string, note?: string) => `- [${line(name)}](${site}${path})${note ? `: ${line(note)}` : ''}`;
  const section = (title: string, lines: string[]) => (lines.length ? [`## ${title}`, '', ...lines, ''] : []);

  const body = [
    '# Abudhabi Malayalees',
    '',
    `> ${ABOUT.faqs[0].a}`,
    '',
    'Also written as Abu Dhabi Malayalees and അബുദാബി മലയാളികൾ. Members’ personal details are never published.',
    '',
    ...section('Key facts', [
      '- What: a free community website for Malayalees (people from Kerala) in Abu Dhabi and Al Ain.',
      '- Cost: everything is free, including membership and the privilege card. No paid plans.',
      `- To join: fill in the group registration form at ${site}/adm-group-registration.`,
      '- Posts, reviews and listings are checked by an admin before they appear.',
      ...(phone ? [`- Phone (calls only): ${phone}`] : []),
    ]),
    ...section('Main pages', [
      link('Group registration', '/adm-group-registration', 'Free. Gives each member a membership number. Form in English.'),
      link('LLH Privilege Card', '/adm-llh-privilege-card', 'Free healthcare discount card for group members, one per family.'),
      link('Jobs', '/jobs'),
      link('Business directory', '/business-directory'),
      link('Healthcare', '/healthcare', 'Hospitals, clinics and doctors in Abu Dhabi.'),
      link('Events', '/events'),
      link('Classifieds', '/classifieds'),
      link('News', '/news'),
      link('Info Hub', '/info', 'Guides for newcomers and residents, with sources and the date last checked.'),
      link('Community notices', '/notices', 'Announcements, condolences and lost and found, checked by an admin. No names are shown.'),
      link('Ask the community', '/ask', 'Questions about life in Abu Dhabi with answers from members, checked by an admin. No names are shown.'),
      link('Travel between Abu Dhabi and Kerala', '/travel', 'Baggage, gold, cash and medicine rules with official links, and the four Kerala airports.'),
      link('NORKA help', '/norka', 'NORKA, welfare fund and legal aid with official links. In Malayalam.'),
      link('Associations', '/associations', 'Registered Indian associations in Abu Dhabi and Al Ain.'),
      link('Register an organisation', '/register-organisation', 'How a community organisation in Abu Dhabi gets a free page and posts its events.'),
      link('Support partners', '/partners', 'Companies that support the community, and how a company can join, free.'),
      link('Rooms for rent', '/rooms', 'Checked by an admin before publishing.'),
      link('About', '/about'),
      link('All guides in full', '/llms-full.txt'),
      link('News and events feed', '/feed.xml'),
      link('Contact', '/contact'),
    ]),
    ...section('Guides', guides.slice(0, 100).map((g) => link(g.title, `/info/${g.category}/${g.slug}`, INFO_CATEGORIES.find((c) => c.slug === g.category)?.label))),
    ...section('News', news.slice(0, 30).map((n) => link(n.title, `/news/${n.slug}`))),
    ...section('Businesses', businesses.slice(0, 100).map((b) => link(b.name, `/business-directory/${b.id}`))),
    ...section('Questions and answers', [...ABOUT.faqs, ...Object.values(PAGE_FAQS).flatMap((p) => p.faqs)].flatMap((f) => [`### ${f.q}`, '', f.a, ''])),
    ...section('Contact', [...(email ? [`- Email: ${email}`] : []), ...(phone ? [`- Phone: ${phone}`] : [])]),
  ].join('\n');

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
