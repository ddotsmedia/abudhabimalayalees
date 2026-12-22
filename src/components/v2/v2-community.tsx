import Link from 'next/link';
import { BookOpen, Briefcase, CalendarDays, ChevronLeft, ChevronRight, IdCard, Images, Newspaper, Store, Tag, Users, type LucideIcon } from 'lucide-react';
import { getCommunityData, parseMonth, type FeedItem } from '@/components/v2/community-data';
import { CAT_LABEL, initial } from '@/components/v2/v2-business-card';
import { v2FontVars } from '@/components/v2/fonts';

const MENU: [string, string, LucideIcon][] = [
  ['Events', '/events', CalendarDays], ['Jobs', '/jobs', Briefcase], ['Businesses', '/business-directory', Store], ['Info Hub', '/info', BookOpen],
  ['News', '/news', Newspaper], ['Classifieds', '/classifieds', Tag], ['Gallery', '/gallery', Images], ['Members', '/directory', Users], ['LLH card', '/adm-llh-privilege-card', IdCard],
];
const KIND: Record<FeedItem['kind'], { Icon: LucideIcon; tint: string; cta: string }> = {
  News: { Icon: Newspaper, tint: 'bg-[#E6F0FF] text-v2-brand', cta: 'Read more' },
  Job: { Icon: Briefcase, tint: 'bg-v2-green-tint text-v2-green', cta: 'View job' },
  Guide: { Icon: BookOpen, tint: 'bg-v2-teal-tint text-v2-teal', cta: 'Open guide' },
};
const TZ = { timeZone: 'Asia/Dubai' } as const;
const fmtDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', ...TZ });
const fmtWhen = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', ...TZ });

function Calendar({ month, eventDays }: { month: Date; eventDays: Set<number> }) {
  const y = month.getUTCFullYear();
  const m = month.getUTCMonth();
  const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const link = (n: number) => `/community?month=${new Date(Date.UTC(y, m + n, 1)).toISOString().slice(0, 7)}`;
  const today = new Intl.DateTimeFormat('en-CA', TZ).format(new Date());
  const name = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(month);
  const arrow = 'grid size-11 place-items-center rounded-full text-v2-brand hover:bg-v2-ground';
  return (
    <section className="v2-card p-4" aria-label={`Event calendar, ${name}`}>
      <div className="mb-2 flex items-center justify-between">
        <Link href={link(-1)} scroll={false} aria-label="Previous month" className={arrow}><ChevronLeft className="size-5" aria-hidden="true" /></Link>
        <h2 className="v2-head font-bold">{name}</h2>
        <Link href={link(1)} scroll={false} aria-label="Next month" className={arrow}><ChevronRight className="size-5" aria-hidden="true" /></Link>
      </div>
      <div className="grid grid-cols-7 text-center text-sm">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <span key={d} className="pb-1 text-xs text-v2-muted">{d}</span>)}
        {Array.from({ length: month.getUTCDay() }, (_, i) => <span key={`b${i}`} />)}
        {Array.from({ length: days }, (_, i) => {
          const d = i + 1;
          const isToday = today === `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          const has = eventDays.has(d);
          return (
            <span key={d} className="flex h-10 flex-col items-center justify-center">
              <span aria-current={isToday ? 'date' : undefined} className={`grid size-7 place-items-center rounded-full ${isToday ? 'bg-v2-brand font-semibold text-white' : has ? 'font-semibold' : ''}`}>{d}</span>
              <span aria-hidden="true" className={`size-1.5 rounded-full ${has ? 'bg-v2-gold' : ''}`} />
              {has && <span className="sr-only">has events</span>}
            </span>
          );
        })}
      </div>
    </section>
  );
}

export async function V2Community({ month: monthParam }: { month?: string }) {
  const month = parseMonth(monthParam);
  const d = await getCommunityData(month);
  const seeAll = 'inline-flex min-h-11 items-center text-sm font-semibold text-v2-brand';
  return (
    <main id="main-content" className={`${v2FontVars} flex-1 bg-v2-ground text-v2-ink`}>
      <div className="v2-wrap grid gap-6 py-8 lg:grid-cols-[200px_minmax(0,1fr)_320px]">
        <nav aria-label="Community" className="-mx-6 flex gap-2 overflow-x-auto px-6 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0">
          {MENU.map(([label, href, Icon]) => (
            <Link key={href} href={href} className="inline-flex min-h-11 shrink-0 items-center gap-3 rounded-full border border-v2-line bg-white px-4 text-[15px] font-medium hover:text-v2-brand lg:rounded-xl lg:border-0 lg:bg-transparent lg:px-3 lg:hover:bg-white">
              <Icon className="size-5 text-v2-muted" aria-hidden="true" />{label}
            </Link>
          ))}
        </nav>

        <div className="min-w-0">
          <h1 className="v2-head text-[28px] font-extrabold">Community</h1>
          <p className="mt-1 text-v2-muted">The latest from Malayalees in Abu Dhabi.</p>
          <div className="mt-5 flex flex-col gap-4">
            {d.feed.length === 0 && (
              <div className="v2-card p-8 text-center">
                <h2 className="v2-head text-lg font-bold">Be the first to share something</h2>
                <p className="mt-1 text-v2-muted">Post a job or list your business. Both are free.</p>
                <div className="mt-4 flex flex-wrap justify-center gap-3">
                  <Link href="/jobs/new" className="inline-flex min-h-11 items-center rounded-[10px] bg-v2-brand px-5 text-sm font-semibold text-white">Post a job</Link>
                  <Link href="/business-register" className="inline-flex min-h-11 items-center rounded-[10px] border border-[#cbd3e3] bg-white px-5 text-sm font-semibold">List a business</Link>
                </div>
              </div>
            )}
            {d.feed.map((f) => {
              const { Icon, tint, cta } = KIND[f.kind];
              return (
                <article key={f.key} className="v2-card flex gap-4 p-5">
                  <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${tint}`}><Icon className="size-5" aria-hidden="true" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] text-v2-muted">{f.kind} · {fmtDate.format(f.at)}</p>
                    <h2 className="v2-head mt-0.5 text-lg leading-snug font-bold">{f.title}</h2>
                    {f.text && <p className="mt-1 line-clamp-3 text-[15px] leading-relaxed text-v2-muted">{f.text}</p>}
                    <Link href={f.href} aria-label={`${cta}: ${f.title}`} className={seeAll}>{cta} →</Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        <aside className="flex min-w-0 flex-col gap-5">
          <Calendar month={month} eventDays={d.eventDays} />
          <section className="v2-card p-5">
            <div className="flex items-center justify-between"><h2 className="v2-head font-bold">Upcoming events</h2><Link href="/events" className={seeAll}>See all</Link></div>
            {d.upcoming.length === 0 ? <p className="text-sm text-v2-muted">No upcoming events yet.</p> : d.upcoming.map((e) => (
              <Link key={e.id} href={`/events/${e.id}`} className="mt-2 block rounded-xl bg-v2-gold-tint p-3 hover:brightness-[0.98]">
                <b className="v2-head block text-[15px] leading-snug">{e.title}</b>
                <span className="text-[13px] text-[#6b4600]">{[fmtWhen.format(e.start), e.venue ?? e.city].filter(Boolean).join(' · ')}</span>
              </Link>
            ))}
          </section>
          {d.shops.length > 0 && (
            <section className="v2-card p-5">
              <div className="flex items-center justify-between"><h2 className="v2-head font-bold">Verified businesses</h2><Link href="/business-directory" className={seeAll}>See all</Link></div>
              {d.shops.map((b) => (
                <Link key={b.id} href={`/business-directory/${b.id}`} className="mt-2 flex min-h-11 items-center gap-3 rounded-xl p-1 hover:bg-v2-ground">
                  <span className="v2-head grid size-11 shrink-0 place-items-center rounded-xl bg-[#E6F0FF] font-bold text-v2-brand">{initial(b.name)}</span>
                  <span className="min-w-0"><b className="block truncate text-[15px]">{b.name}</b><span className="text-[13px] text-v2-muted">{[CAT_LABEL[b.category] ?? 'Business', b.area].filter(Boolean).join(' · ')}</span></span>
                </Link>
              ))}
            </section>
          )}
        </aside>
      </div>
    </main>
  );
}
