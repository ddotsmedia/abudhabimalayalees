import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { and, desc, eq, gte, isNull, or } from 'drizzle-orm';
import { ArrowRight, BedDouble, BriefcaseBusiness, Building2, CalendarDays, CalendarPlus, IdCard, MessageCircle, MessageCircleQuestion, ShoppingBag, SlidersHorizontal, Store, Tag, UserPen, type LucideIcon } from 'lucide-react';
import { auth } from '@/lib/auth';
import { db } from '@/server/db';
import { businesses, classifieds, events, jobs, memberOffers, organisations } from '@/server/db/schema';
import { EVENT_STATE } from '@/lib/organisation-kinds';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { MembershipNumberSection } from '@/components/profile/membership-number';
import { MemberSteps } from '@/components/dashboard/member-steps';

export const metadata: Metadata = { title: 'My page | Abudhabi Malayalees', robots: { index: false } };

const DO: [string, string, LucideIcon][] = [
  ['My card', '/my-card', IdCard],
  ['My details', '/edit-registration', UserPen],
  ['Add an event', '/events/new', CalendarPlus],
  ['Post a job', '/jobs/new', BriefcaseBusiness],
  ['Offer a room', '/classifieds/new?category=rooms', BedDouble],
  ['Sell an item', '/classifieds/new', ShoppingBag],
  ['Ask a question', '/ask/new', MessageCircleQuestion],
  ['My organisation', '/register-organisation', Building2],
];
const TZ = { timeZone: 'Asia/Dubai' } as const;
const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', ...TZ });
const WHEN = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', ...TZ });
const WAITING = 'Waiting for our check';
const LIVE = 'On the website';
const BOX = 'rounded-2xl border border-border bg-card p-5 sm:p-6';
const MORE = 'inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-[#1f4fd8]';

type Post = { id: string; kind: string; title: string; state: string; href: string | null; at: Date };

/** Everything this person posted, newest first. */
async function myPosts(userId: string, now: Date): Promise<Post[]> {
  const [j, c, e, b, o] = await Promise.all([
    db.select({ id: jobs.id, title: jobs.title, status: jobs.status, end: jobs.expiresAt, at: jobs.createdAt }).from(jobs).where(eq(jobs.posterId, userId)).orderBy(desc(jobs.createdAt)).limit(10),
    db.select({ id: classifieds.id, title: classifieds.title, status: classifieds.status, wait: classifieds.needsReview, end: classifieds.expiresAt, at: classifieds.createdAt }).from(classifieds).where(eq(classifieds.posterId, userId)).orderBy(desc(classifieds.createdAt)).limit(10),
    db.select({ id: events.id, title: events.title, status: events.status, end: events.endDate, at: events.createdAt }).from(events).where(eq(events.organizerId, userId)).orderBy(desc(events.createdAt)).limit(10),
    db.select({ id: businesses.id, title: businesses.name, status: businesses.status, at: businesses.createdAt }).from(businesses).where(eq(businesses.ownerId, userId)).orderBy(desc(businesses.createdAt)).limit(10),
    db.select({ id: organisations.id, slug: organisations.slug, title: organisations.name, status: organisations.status, at: organisations.createdAt }).from(organisations).where(eq(organisations.ownerId, userId)),
  ]);
  const over = (d: Date | null) => !!d && d < now;
  const row = (kind: string, p: { id: string; title: string; at: Date }, state: string, address: string): Post => ({ id: p.id, kind, title: p.title, at: p.at, state, href: state === LIVE ? address : null });
  return [
    ...j.map((p) => row('Job', p, p.status === 'draft' ? WAITING : p.status !== 'published' ? 'Closed' : over(p.end) ? 'Finished' : LIVE, `/jobs/${p.id}`)),
    ...c.map((p) => row('Classified', p, p.status === 'active' && p.wait ? WAITING : p.status !== 'active' ? 'Closed' : over(p.end) ? 'Finished' : LIVE, `/classifieds/${p.id}`)),
    ...e.map((p) => row('Event', p, p.status === 'published' && over(p.end) ? 'Finished' : EVENT_STATE[p.status] ?? 'Closed', `/events/${p.id}`)),
    ...b.map((p) => row('Business', p, p.status === 'published' ? LIVE : WAITING, `/business-directory/${p.id}`)),
    ...o.map((p) => row('Organisation', p, p.status === 'approved' ? LIVE : p.status === 'pending' ? WAITING : 'Not approved', `/associations/${p.slug}`)),
  ].sort((x, y) => y.at.getTime() - x.at.getTime());
}

export default async function MyPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect('/login?redirect=/dashboard');
  const now = new Date();
  const today = new Intl.DateTimeFormat('en-CA', TZ).format(now);
  const [posts, offers, next] = await Promise.all([
    myPosts(session.user.id, now),
    db.select({ id: memberOffers.id, name: memberOffers.businessName, offer: memberOffers.offer, area: memberOffers.area }).from(memberOffers).where(and(eq(memberOffers.isPublished, true), or(isNull(memberOffers.validUntil), gte(memberOffers.validUntil, today)))).orderBy(desc(memberOffers.createdAt)).limit(3),
    db.select({ id: events.id, title: events.title, start: events.startDate, venue: events.venue }).from(events).where(and(eq(events.status, 'published'), gte(events.endDate, now))).orderBy(events.startDate).limit(3),
  ]);
  const first = session.user.name?.trim().split(/\s+/)[0];
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background text-foreground">
        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <p lang="ml" className="font-semibold text-[#7a5200]">സ്വാഗതം</p>
          <h1 className="font-heading text-3xl font-bold break-words sm:text-4xl">{first ? `Hello, ${first}` : 'My page'}</h1>

          <nav aria-label="Things to do" className="mt-6">
            <ul className="grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-9">
              {[...DO, ['My business', posts.some((p) => p.kind === 'Business') ? '/business-settings' : '/business-register', Store] as (typeof DO)[number]].map(([label, href, Icon]) => (
                <li key={href}>
                  <Link href={href} className="flex h-full min-h-24 flex-col items-center justify-start gap-2 rounded-2xl border border-border bg-card px-1 py-3 text-center text-[13px] leading-tight font-semibold hover:border-[#1f4fd8]">
                    <span className="grid size-10 place-items-center rounded-xl bg-[#e6eeff] text-[#1f4fd8]"><Icon className="size-5" aria-hidden="true" /></span>{label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
            <div className="flex min-w-0 flex-col gap-6 lg:order-2">
              <MembershipNumberSection />
              <MemberSteps />
            </div>
            <div className="flex min-w-0 flex-col gap-6">
              <section aria-labelledby="posts-title" className={BOX}>
                <h2 id="posts-title" className="font-heading text-xl font-semibold">My posts</h2>
                {posts.length === 0 ? <p className="mt-2 text-text-secondary">You have not posted anything yet. Choose one of the boxes above. It is free.</p> : (
                  <ul className="mt-2 divide-y divide-border">
                    {posts.slice(0, 12).map((p) => (
                      <li key={p.kind + p.id} data-testid="my-post" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
                        <span className="min-w-0">
                          {p.href ? <Link href={p.href} className="font-semibold break-words text-[#1f4fd8] underline">{p.title}</Link> : <span className="font-semibold break-words">{p.title}</span>}
                          <span className="block text-sm text-text-secondary">{p.kind}, {DAY.format(p.at)}</span>
                        </span>
                        <span className={`rounded-full px-3 py-1 text-sm font-medium ${p.state === LIVE ? 'bg-[#e3f5ea] text-[#0b6b3a]' : p.state === WAITING ? 'bg-[#fff0dc] text-[#8a4b00]' : 'bg-muted'}`}>{p.state}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {posts.length > 0 && <Link href="/dashboard/more" className={MORE}>Change or delete my jobs and classifieds <ArrowRight className="size-4" aria-hidden="true" /></Link>}
              </section>

              <section aria-labelledby="events-title" className={BOX}>
                <div className="flex items-center justify-between gap-3"><h2 id="events-title" className="font-heading text-xl font-semibold">Coming events</h2><Link href="/events" className={MORE}>All events <ArrowRight className="size-4" aria-hidden="true" /></Link></div>
                {next.length === 0 ? <p className="mt-1 text-text-secondary">No events are listed now.</p> : next.map((e) => (
                  <Link key={e.id} href={`/events/${e.id}`} className="mt-3 flex items-start gap-3 rounded-xl bg-[#ece9fb] p-4 text-[#2f2566] hover:brightness-[0.98]"><CalendarDays className="mt-0.5 size-5 shrink-0" aria-hidden="true" /><span className="min-w-0"><b className="block break-words">{e.title}</b><span className="text-sm">{WHEN.format(e.start)}{e.venue ? `, ${e.venue}` : ''}</span></span></Link>
                ))}
              </section>

              <section aria-labelledby="offers-title" className={BOX}>
                <div className="flex items-center justify-between gap-3"><h2 id="offers-title" className="font-heading text-xl font-semibold">Offers for you</h2><Link href="/offers" className={MORE}>All offers <ArrowRight className="size-4" aria-hidden="true" /></Link></div>
                {offers.length === 0 ? <p className="mt-1 text-text-secondary">No offers yet. Companies can join on the <Link href="/partners" className="font-semibold text-[#1f4fd8] underline">Discount partners</Link> page.</p> : offers.map((o) => (
                  <Link key={o.id} href="/offers" className="mt-3 flex items-start gap-3 rounded-xl bg-[#fff3d1] p-4 text-[#4a3500] hover:brightness-[0.98]"><Tag className="mt-0.5 size-5 shrink-0" aria-hidden="true" /><span className="min-w-0"><b className="block break-words">{o.offer}</b><span className="text-sm">{o.name}, {o.area}</span></span></Link>
                ))}
              </section>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <a href="https://wa.me/971558984588" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#0b6b3a] px-5 font-semibold text-white hover:bg-[#095730]"><MessageCircle className="size-5" aria-hidden="true" /> Ask us on WhatsApp</a>
            <Link href="/dashboard/more" className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-border bg-card px-5 font-semibold"><SlidersHorizontal className="size-5" aria-hidden="true" /> More tools</Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
