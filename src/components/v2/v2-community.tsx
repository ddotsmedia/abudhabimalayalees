import Link from 'next/link';
import {
  ArrowRight, BedDouble, BookOpen, BriefcaseBusiness, CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, Flag, Globe, Handshake, HeartPulse, IdCard, 
  Lock, MessageCircle, MessagesSquare, Megaphone, Newspaper, Phone, Plane, Search, ShieldCheck, ShoppingBag, Store, UserPlus, type LucideIcon,
} from 'lucide-react';
import { FEED_KINDS, getCommunityData, parseMonth, specialDays, type FeedKind } from '@/components/v2/community-data';
import { CAT_LABEL, initial } from '@/components/v2/v2-business-card';
import { v2FontVars } from '@/components/v2/fonts';

const BLUE = 'bg-[#e6eeff] text-[#1f4fd8]';
const GREEN = 'bg-[#e3f4ea] text-[#0b6b3a]';
const RED = 'bg-[#fdeae2] text-[#a33a12]';
const GOLD = 'bg-[#fff3d1] text-[#7a5200]';
const VIOLET = 'bg-[#ece9fb] text-[#4a3d8f]';
const TEAL = 'bg-v2-teal-tint text-v2-teal';

const SHARE: [string, string, string, LucideIcon, string][] = [
  ['An event', 'A programme, match or class', '/events/new', CalendarPlus, VIOLET],
  ['A job', 'Help someone find work', '/jobs/new', BriefcaseBusiness, GREEN],
  ['A room', 'A room or bed space for rent', '/classifieds/new?category=rooms', BedDouble, RED],
  ['An item', 'Something to sell or give', '/classifieds/new', ShoppingBag, BLUE],
  ['A business', 'Get found by the community', '/business-register', Store, GOLD],
  ['News or an idea', 'Call our team', 'tel:+971558984588', Phone, TEAL],
];
const HELP: [string, string, string, LucideIcon, string][] = [
  ['Ask a question', 'Answers from our community', '/ask', MessagesSquare, BLUE],
  ['Notices', 'Announcements, lost and found', '/notices', Megaphone, BLUE],
  ['Info Hub', 'Guides for life in Abu Dhabi', '/info', BookOpen, TEAL],
  ['NORKA help', 'ID card, insurance and pension', '/norka', Globe, RED],
  ['Travel to Kerala', 'Baggage, gold and airports', '/travel', Plane, BLUE],
  ['Healthcare', 'Hospitals, clinics and doctors', '/healthcare', HeartPulse, RED],
  ['Associations', 'Kerala and Indian associations', '/associations', Flag, VIOLET],
  ['LLH Privilege Card', 'Free for members', '/adm-llh-privilege-card', IdCard, GOLD],
  ['Support partners', 'Companies that support us', '/partners', Handshake, GOLD],
];
const KIND: Record<FeedKind, { Icon: LucideIcon; tint: string; cta: string; many: string }> = {
  News: { Icon: Newspaper, tint: BLUE, cta: 'Read more', many: 'News' },
  Event: { Icon: CalendarDays, tint: VIOLET, cta: 'See the event', many: 'Events' },
  Job: { Icon: BriefcaseBusiness, tint: GREEN, cta: 'See the job', many: 'Jobs' },
  Room: { Icon: BedDouble, tint: RED, cta: 'See the room', many: 'Rooms' },
  Classified: { Icon: ShoppingBag, tint: BLUE, cta: 'See the item', many: 'Classifieds' },
  Business: { Icon: Store, tint: GOLD, cta: 'See the business', many: 'Businesses' },
  Guide: { Icon: BookOpen, tint: TEAL, cta: 'Open the guide', many: 'Guides' },
};
const PROMISE: [LucideIcon, string, string][] = [
  [UserPlus, 'Free for everyone', 'There is no fee to join, to post or to use the card.'],
  [ShieldCheck, 'Checked by our team', 'People see your post after our team has checked it.'],
  [Lock, 'Your details are private', 'Only our admins see your registration. We do not sell it.'],
];
const FAQ: [string, string][] = [
  ['How do I join?', 'Press "Join Abudhabi Malayalees" and fill in the form. You get your own membership number. It is free.'],
  ['What do I need to post something?', 'A free account on this website. Our team checks your post, and then it appears here.'],
  ['Who can see my mobile number?', 'Your registration details are only for our admins. In a post, you decide which contact details you write.'],
  ['How do I get the LLH Privilege Card?', 'First join Abudhabi Malayalees. Then use your membership number in the LLH form.'],
];
const TZ = { timeZone: 'Asia/Dubai' } as const;
const fmtDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', ...TZ });
const fmtWhen = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', ...TZ });
const SEE_ALL = 'inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-v2-brand';

type Day = { day: number; name: string; href?: string };

function Calendar({ month, days, show }: { month: Date; days: Day[]; show?: FeedKind }) {
  const y = month.getUTCFullYear();
  const m = month.getUTCMonth();
  const count = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const now = parseMonth(undefined);
  const away = (y - now.getUTCFullYear()) * 12 + m - now.getUTCMonth();
  const link = (n: number) => `/community?month=${new Date(Date.UTC(y, m + n, 1)).toISOString().slice(0, 7)}${show ? `&show=${show}` : ''}`;
  const today = new Intl.DateTimeFormat('en-CA', TZ).format(new Date());
  const name = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(month);
  const arrow = 'grid size-11 place-items-center rounded-full text-v2-brand hover:bg-v2-ground';
  const events = new Set(days.filter((d) => d.href).map((d) => d.day));
  const special = new Set(days.filter((d) => !d.href).map((d) => d.day));
  return (
    <section className="v2-card p-4 sm:p-5" aria-label={`Calendar, ${name}`}>
      <div className="mb-2 flex items-center justify-between">
        {away > -12 ? <Link href={link(-1)} scroll={false} rel="nofollow" aria-label="Previous month" className={arrow}><ChevronLeft className="size-5" aria-hidden="true" /></Link> : <span className="size-11" />}
        <h2 className="v2-head font-bold">{name}</h2>
        {away < 12 ? <Link href={link(1)} scroll={false} rel="nofollow" aria-label="Next month" className={arrow}><ChevronRight className="size-5" aria-hidden="true" /></Link> : <span className="size-11" />}
      </div>
      <div className="grid grid-cols-7 text-center text-sm">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <span key={d} className="pb-1 text-xs text-v2-muted">{d}</span>)}
        {Array.from({ length: month.getUTCDay() }, (_, i) => <span key={`b${i}`} />)}
        {Array.from({ length: count }, (_, i) => {
          const d = i + 1;
          const isToday = today === `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          const look = isToday ? 'bg-v2-brand font-semibold text-white' : events.has(d) ? 'bg-[#ece9fb] font-semibold text-[#4a3d8f]' : special.has(d) ? 'bg-[#fff3d1] font-semibold text-[#7a5200]' : '';
          return <span key={d} className="flex h-10 items-center justify-center"><span aria-current={isToday ? 'date' : undefined} className={`grid size-9 place-items-center rounded-full ${look}`}>{d}</span></span>;
        })}
      </div>
      {days.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1 border-t border-v2-line pt-3">
          {days.slice(0, 8).map((d) => (
            <li key={`${d.day}${d.name}`} className="flex min-h-9 items-center gap-3 text-sm">
              <span className={`grid size-8 shrink-0 place-items-center rounded-lg font-bold ${d.href ? VIOLET : GOLD}`}>{d.day}</span>
              {d.href ? <Link href={d.href} className="min-w-0 flex-1 truncate py-2.5 font-semibold text-v2-brand hover:underline">{d.name}</Link> : <span className="min-w-0">{d.name}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Tile({ item: [title, text, href, Icon, tint] }: { item: [string, string, string, LucideIcon, string] }) {
  const inside = (
    <>
      <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${tint}`}><Icon className="size-[22px]" aria-hidden="true" /></span>
      <span className="min-w-0"><b className="v2-head block leading-snug">{title}</b><span className="block text-[13px] leading-snug text-v2-muted">{text}</span></span>
    </>
  );
  const look = 'v2-card flex h-full flex-col gap-3 p-4 hover:border-v2-brand sm:flex-row sm:items-center';
  if (href.startsWith('tel:')) return <a href={href} className={look}>{inside}</a>;
  return href.startsWith('http') ? <a href={href} target="_blank" rel="noopener noreferrer" className={look}>{inside}</a> : <Link href={href} className={look}>{inside}</Link>;
}

export async function V2Community({ month: monthParam, show }: { month?: string; show?: FeedKind }) {
  const month = parseMonth(monthParam);
  const d = await getCommunityData(month);
  const days: Day[] = [...d.days, ...specialDays(month)].sort((a, b) => a.day - b.day);
  const kinds = FEED_KINDS.filter((k) => k === show || d.feed.some((f) => f.kind === k));
  const feed = d.feed.filter((f) => !show || f.kind === show).slice(0, show ? 15 : 6);
  const filter = (k?: FeedKind) => `/community${k || monthParam ? '?' : ''}${[k && `show=${k}`, monthParam && `month=${month.toISOString().slice(0, 7)}`].filter(Boolean).join('&')}`;
  const chip = (k: FeedKind | undefined, label: string) => <Link key={label} href={filter(k)} scroll={false} rel="nofollow" aria-current={show === k ? 'true' : undefined} className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-semibold ${show === k ? 'bg-v2-ink text-white' : 'border border-v2-line bg-white'}`}>{label}</Link>;
  return (
    <main id="main-content" className={`${v2FontVars} flex-1 bg-v2-ground text-v2-ink`}>
      <section className="relative overflow-hidden bg-[#04042b] text-white">
        <svg aria-hidden="true" viewBox="0 0 600 400" preserveAspectRatio="xMaxYMid slice" className="absolute inset-0 size-full opacity-50">
          <g fill="none" stroke="#f2c14e" strokeOpacity=".35" strokeWidth="2">{[70, 105, 140, 175].map((r) => <circle key={r} cx="520" cy="200" r={r} strokeDasharray={r % 2 ? '10 8' : undefined} />)}</g>
          <g fill="#f2c14e" fillOpacity=".5">{Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2; const x = (520 + Math.cos(t) * 122).toFixed(1); const y = (200 + Math.sin(t) * 122).toFixed(1); return <ellipse key={i} cx={x} cy={y} rx="11" ry="4" transform={`rotate(${i * 15} ${x} ${y})`} />; })}</g>
        </svg>
        <div className="v2-wrap relative py-10 sm:py-14">
          <p lang="ml" className="font-semibold text-[#f2c14e]">നമ്മുടെ കൂട്ടായ്മ, അബുദാബിയിൽ</p>
          <h1 className="v2-head mt-2 text-4xl leading-tight font-extrabold sm:text-5xl">Community</h1>
          <p className="mt-3 max-w-xl text-lg text-[#d5daf0]">See what is new, share something useful, and find help from Malayalees in Abu Dhabi.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/adm-group-registration" className="inline-flex min-h-12 items-center gap-2 rounded-[10px] bg-v2-gold px-5 font-semibold text-v2-navy hover:brightness-105"><UserPlus className="size-5" aria-hidden="true" /> Join Abudhabi Malayalees</Link>
            {d.groupUrl && <a href={d.groupUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 rounded-[10px] bg-[#0b6b3a] px-5 font-semibold text-white hover:bg-[#095730]"><MessageCircle className="size-5" aria-hidden="true" /> WhatsApp group</a>}
          </div>
          <form action="/search" role="search" className="mt-6 flex max-w-xl items-center gap-2 rounded-2xl bg-white p-1.5 text-v2-ink">
            <Search className="ml-3 size-5 shrink-0 text-v2-muted" aria-hidden="true" />
            <input name="q" type="search" aria-label="Search the website" placeholder="Jobs, businesses, events" className="h-11 min-w-0 flex-1 bg-transparent text-base outline-none" />
            <button type="submit" className="h-11 rounded-[10px] bg-v2-brand px-5 font-semibold text-white hover:bg-v2-brand-hover">Search</button>
          </form>
        </div>
      </section>

      <div className="v2-wrap py-8 sm:py-10">
        <section aria-labelledby="share-title">
          <h2 id="share-title" className="v2-head text-2xl font-bold">What do you want to share?</h2>
          <p className="mt-1 text-v2-muted">It is free. Our team checks every post before people see it.</p>
          <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">{SHARE.map((x) => <li key={x[0]}><Tile item={x} /></li>)}</ul>
        </section>

        <div className="mt-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex min-w-0 flex-col gap-10">
            <section aria-labelledby="feed-title">
              <h2 id="feed-title" className="v2-head text-2xl font-bold">What is new</h2>
              {kinds.length > 1 && <div role="group" aria-label="Show" className="-mx-6 mt-3 flex gap-2 overflow-x-auto px-6 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">{chip(undefined, 'All')}{kinds.map((k) => chip(k, KIND[k].many))}</div>}
              <div className="mt-4 flex flex-col gap-3">
                {feed.length === 0 && (
                  <div className="v2-card p-8 text-center">
                    <h3 className="v2-head text-lg font-bold">Be the first to share something</h3>
                    <p className="mt-1 text-v2-muted">Choose one of the boxes above. It takes a few minutes.</p>
                  </div>
                )}
                {feed.map((f) => {
                  const { Icon, tint, cta } = KIND[f.kind];
                  return (
                    <article key={f.key} data-testid="feed-item" className="v2-card flex gap-4 p-4 sm:p-5">
                      <span className={`grid size-12 shrink-0 place-items-center rounded-xl ${tint}`}><Icon className="size-6" aria-hidden="true" /></span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] text-v2-muted">{f.kind} · {fmtDate.format(f.at)}</p>
                        <h3 className="v2-head mt-0.5 text-lg leading-snug font-bold break-words">{f.title}</h3>
                        {f.text && <p className="mt-1 line-clamp-3 text-[15px] leading-relaxed break-words text-v2-muted">{f.text}</p>}
                        <div className="flex flex-wrap items-center gap-x-5">
                          <Link href={f.href} aria-label={`${cta}: ${f.title}`} className={SEE_ALL}>{cta} <ArrowRight className="size-4" aria-hidden="true" /></Link>
                          <a href={`https://wa.me/?text=${encodeURIComponent(`${f.title}\nhttps://abudhabimalayalees.com${f.href}`)}`} target="_blank" rel="noopener noreferrer" aria-label={`Send on WhatsApp: ${f.title}`} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[#0b6b3a]"><MessageCircle className="size-4" aria-hidden="true" /> Send</a>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            <section aria-labelledby="help-title">
              <h2 id="help-title" className="v2-head text-2xl font-bold">Find help and benefits</h2>
              <ul className="mt-4 grid grid-cols-2 gap-3">{HELP.map((x) => <li key={x[0]}><Tile item={x} /></li>)}</ul>
            </section>

            <section aria-labelledby="faq-title">
              <h2 id="faq-title" className="v2-head text-2xl font-bold">Questions people ask</h2>
              <div className="v2-card mt-4 divide-y divide-v2-line">
                {FAQ.map(([q, a]) => (
                  <details key={q} className="group px-5">
                    <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 font-semibold [&::-webkit-details-marker]:hidden">{q}<ChevronRight className="size-5 shrink-0 text-v2-muted transition-transform group-open:rotate-90 motion-reduce:transition-none" aria-hidden="true" /></summary>
                    <p className="pb-4 text-v2-muted">{a}</p>
                  </details>
                ))}
              </div>
            </section>
          </div>

          <aside className="flex min-w-0 flex-col gap-5">
            <Calendar month={month} days={days} show={show} />
            <section className="v2-card p-5">
              <div className="flex items-center justify-between"><h2 className="v2-head font-bold">Upcoming events</h2><Link href="/events" className={SEE_ALL}>See all</Link></div>
              {d.upcoming.length === 0 ? (
                <div className="mt-1 rounded-xl bg-[#ece9fb] p-4 text-[#2f2566]">
                  <p className="text-sm">No events are listed yet. Do you know about one?</p>
                  <Link href="/events/new" className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold underline"><CalendarPlus className="size-4" aria-hidden="true" /> Add an event</Link>
                </div>
              ) : d.upcoming.map((e) => (
                <Link key={e.id} href={`/events/${e.id}`} className="mt-2 block rounded-xl bg-[#ece9fb] p-3 text-[#2f2566] hover:brightness-[0.98]">
                  <b className="v2-head block text-[15px] leading-snug break-words">{e.title}</b>
                  <span className="text-[13px]">{[fmtWhen.format(e.start), e.venue ?? e.city].filter(Boolean).join(' · ')}</span>
                </Link>
              ))}
            </section>
            {d.shops.length > 0 && (
              <section className="v2-card p-5">
                <div className="flex items-center justify-between"><h2 className="v2-head font-bold">Verified businesses</h2><Link href="/business-directory" className={SEE_ALL}>See all</Link></div>
                {d.shops.map((b) => (
                  <Link key={b.id} href={`/business-directory/${b.id}`} className="mt-2 flex min-h-11 items-center gap-3 rounded-xl p-1 hover:bg-v2-ground">
                    <span className="v2-head grid size-11 shrink-0 place-items-center rounded-xl bg-[#E6F0FF] font-bold text-v2-brand">{initial(b.name)}</span>
                    <span className="min-w-0"><b className="line-clamp-2 text-[15px] leading-snug break-words">{b.name}</b><span className="text-[13px] text-v2-muted">{[CAT_LABEL[b.category] ?? 'Business', b.area].filter(Boolean).join(' · ')}</span></span>
                  </Link>
                ))}
              </section>
            )}
          </aside>
        </div>

        <section aria-label="Our promise" className="mt-10 grid gap-6 rounded-3xl bg-[#0b6b3a] p-6 text-white sm:grid-cols-3 sm:p-8">
          {PROMISE.map(([Icon, title, text]) => <div key={title} className="flex items-start gap-3"><Icon className="mt-0.5 size-6 shrink-0 text-[#f2c14e]" aria-hidden="true" /><div><h2 className="v2-head font-bold">{title}</h2><p className="mt-1 text-[15px]">{text}</p></div></div>)}
        </section>
      </div>
    </main>
  );
}
