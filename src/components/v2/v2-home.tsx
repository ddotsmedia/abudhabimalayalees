import Image from 'next/image';
import Link from 'next/link';
import { BookOpen, Briefcase, CalendarDays, Check, IdCard, Lightbulb, Newspaper, ShoppingBag, UsersRound, Search, Stethoscope, Store, Tag, UtensilsCrossed, type LucideIcon } from 'lucide-react';
import { getHomeData } from '@/components/v2/home-data';
import { BusinessCard } from '@/components/v2/v2-business-card';
import { INFO_CATEGORIES } from '@/lib/info-categories';
import { v2FontVars } from '@/components/v2/fonts';

const JOB_TYPE_LABEL: Record<string, string> = { full_time: 'Full-time', part_time: 'Part-time', contract: 'Contract', internship: 'Internship', freelance: 'Freelance' };

/** Phones only: the main pages as one-tap buttons, right under the search box. */
const QUICK: [string, string, LucideIcon, string][] = [
  ['Businesses', '/business-directory', Store, 'bg-[#e6eeff] text-[#1f4fd8]'],
  ['Jobs', '/jobs', Briefcase, 'bg-[#e3f4ea] text-[#0b6b3a]'],
  ['Events', '/events', CalendarDays, 'bg-[#fdeae2] text-[#a33a12]'],
  ['LLH card', '/adm-llh-privilege-card', IdCard, 'bg-[#fff3d1] text-[#7a5200]'],
  ['Network', '/network', UsersRound, 'bg-[#ece9fb] text-[#4a3d8f]'],
  ['Healthcare', '/healthcare', Stethoscope, 'bg-[#e1f5ee] text-[#085041]'],
  ['Classifieds', '/classifieds', ShoppingBag, 'bg-[#fbeaf0] text-[#993556]'],
  ['Suggest', '/suggestions', Lightbulb, 'bg-[#faeeda] text-[#633806]'],
];

function Tile({ href, name, sub, count, Icon, bg, fg }: { href: string; name: string; sub: string; count: number; Icon: LucideIcon; bg: string; fg: string }) {
  return (
    <Link href={href} className="v2-card flex min-h-11 flex-col gap-2 p-4 transition-shadow hover:shadow-md">
      <span className="grid size-11 place-items-center rounded-xl" style={{ background: bg, color: fg }}>
        <Icon className="size-[22px]" strokeWidth={1.8} aria-hidden="true" />
      </span>
      <span className="v2-head text-base font-bold text-v2-ink">{name}</span>
      <span className="text-[13px] text-v2-muted">{count > 0 ? `${count} listed` : sub}</span>
    </Link>
  );
}

export async function V2Home() {
  const d = await getHomeData();
  const now = d.now;
  const fmtDay = new Intl.DateTimeFormat('en-GB', { day: '2-digit', timeZone: 'Asia/Dubai' });
  const fmtMon = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'Asia/Dubai' });
  const fmtTime = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Dubai' });

  return (
    <main id="main-content" className={`${v2FontVars} flex-1 bg-v2-ground text-v2-ink`}>
      <section className="overflow-hidden bg-v2-navy text-white">
        <div className="v2-wrap flex flex-wrap items-center gap-12 py-6 sm:py-12 md:py-[72px]">
          <div className="flex flex-1 basis-[520px] flex-col gap-3 sm:gap-[22px]">
            <span className="v2-ml text-lg text-v2-gold">അബുദാബി മലയാളികൾ</span>
            <h1 className="v2-head text-[24px] font-extrabold leading-[1.15] sm:text-[34px] md:text-[52px]">Everything Malayalees need in Abu Dhabi, in one place</h1>
            <p className="max-w-[560px] text-lg max-sm:hidden leading-relaxed text-[#c7d0e6]">Jobs, trusted businesses, events and guides from your own community. Free for everyone.</p>
            <Link href="/adm-group-registration" className="inline-flex min-h-12 items-center justify-center self-start rounded-[10px] bg-v2-gold px-6 font-semibold text-v2-navy hover:brightness-105 max-sm:hidden">Join Abudhabi Malayalees</Link>
            <form action="/search" method="get" role="search" className="flex max-w-[640px] flex-wrap gap-2 rounded-2xl bg-white p-2">
              <label className="flex min-h-11 flex-1 basis-[200px] items-center gap-2 px-3 text-v2-muted">
                <Search className="size-[22px]" aria-hidden="true" />
                <span className="sr-only">Search</span>
                <input name="q" type="search" required minLength={2} placeholder="Search businesses…" className="w-full bg-transparent text-[15px] text-v2-ink outline-none placeholder:text-v2-muted" />
              </label>
              <button type="submit" className="min-h-11 rounded-[10px] bg-v2-brand px-6 text-sm font-semibold text-white hover:bg-v2-brand-hover">Search</button>
            </form>
            <div className="flex flex-wrap items-center gap-2 text-sm max-sm:hidden">
              <span className="text-[#9fb0d6]">Popular:</span>
              {[['Typing centres', '/business-directory?category=typing'], ['Kerala restaurants', '/business-directory?category=restaurant'], ['Nursing jobs', '/jobs?search=nursing']].map(([l, h]) => (
                <Link key={h} href={h} className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-3.5 text-white hover:bg-white/10">{l}</Link>
              ))}
            </div>
          </div>
          <div className="hidden flex-1 basis-[320px] justify-center lg:flex">
            <Image src="/brand-emblem.webp" alt="" width={460} height={323} priority className="h-auto w-full max-w-[460px]" />
          </div>
        </div>
      </section>

      <nav aria-label="Quick links" className="v2-wrap py-5 sm:hidden">
        <ul className="grid grid-cols-4 gap-x-1 gap-y-3">
          {QUICK.map(([label, href, Icon, tone]) => (
            <li key={href}>
              <Link href={href} className="flex min-h-11 flex-col items-center gap-1.5 text-center text-xs font-semibold">
                <span className={`grid size-12 place-items-center rounded-2xl ${tone}`}><Icon className="size-6" aria-hidden="true" /></span>
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/adm-group-registration" className="mt-4 flex min-h-12 items-center justify-center rounded-[10px] bg-v2-gold px-6 font-semibold text-v2-navy">Join Abudhabi Malayalees</Link>
      </nav>

      <section className="v2-wrap py-12 max-sm:hidden">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          <Tile href="/healthcare" name="Healthcare" sub="Hospitals, clinics & doctors" count={d.counts.doctors} Icon={Stethoscope} bg="#E3F6F8" fg="#0B6E7A" />
          <Tile href="/jobs" name="Jobs" sub="Hiring in Abu Dhabi" count={d.counts.jobs} Icon={Briefcase} bg="#E7F5EE" fg="#0E7A53" />
          <Tile href="/business-directory" name="Businesses" sub="Shops & services" count={d.counts.businesses} Icon={Store} bg="#F1EBFF" fg="#6D3FD6" />
          <Tile href="/events" name="Events" sub="Onam, meetups & more" count={d.counts.events} Icon={CalendarDays} bg="#FFF4DC" fg="#8A5A00" />
          <Tile href="/business-directory?category=restaurant" name="Restaurants" sub="Kerala food nearby" count={d.counts.restaurants} Icon={UtensilsCrossed} bg="#FFECE6" fg="#B4421C" />
          <Tile href="/classifieds" name="Classifieds" sub="Buy, sell, rent" count={d.counts.classifieds} Icon={Tag} bg="#E3F6F8" fg="#0B6E7A" />
          <Tile href="/info" name="Info Hub" sub="Guides for residents" count={0} Icon={BookOpen} bg="#E7F5EE" fg="#0E7A53" />
          <Tile href="/news" name="News" sub="Community updates" count={d.counts.news} Icon={Newspaper} bg="#EEF1F6" fg="#334155" />
        </div>
      </section>

      <section className="v2-wrap pb-12">
        <div className="flex flex-col items-center gap-6 rounded-2xl bg-[#04042b] p-6 text-center text-white md:flex-row md:gap-8 md:p-8 md:text-left">
          <Image src="/llh-emblem-2027.jpg" alt="" width={150} height={150} className="size-[130px] shrink-0 rounded-full md:size-[150px]" />
          <div className="flex-1">
            <h2 className="v2-head text-2xl font-bold md:text-[28px]">LLH Privilege Card 2027</h2>
            <p className="mt-2 max-w-xl text-[#c9d0ec]">One free card for your whole family, with discounts as per hospital policy. Join Abudhabi Malayalees first to get your membership number, then apply for the card.</p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto">
            <Link href="/adm-group-registration" className="inline-flex min-h-12 items-center justify-center rounded-[10px] bg-v2-gold px-6 font-semibold text-v2-navy hover:brightness-105">Join Abudhabi Malayalees</Link>
            <Link href="/adm-llh-privilege-card" className="inline-flex min-h-12 items-center justify-center rounded-[10px] border border-white/40 px-6 font-semibold text-white hover:bg-white/10">Apply for the card</Link>
          </div>
        </div>
      </section>

      {(d.upcoming.length > 0 || d.latestJobs.length > 0) && (
      <section className={`v2-wrap grid gap-5 pb-12 ${d.upcoming.length > 0 && d.latestJobs.length > 0 ? 'md:grid-cols-2' : ''}`}>
        {d.upcoming.length > 0 && (
        <div className="v2-card min-w-0">
          <div className="flex items-center justify-between border-b border-v2-line p-5">
            <h2 className="v2-head text-xl font-bold">Upcoming events</h2>
            <Link href="/events" className="inline-flex min-h-11 items-center text-sm font-semibold text-v2-brand">All events →</Link>
          </div>
          {d.upcoming.map((e) => (
              <div key={e.id} className="flex items-center gap-4 border-b border-v2-line p-4 last:border-0">
                <div className="grid size-14 shrink-0 place-items-center rounded-xl bg-v2-gold-tint text-center leading-tight text-[#8A5A00]">
                  <span className="v2-head text-lg font-bold">{fmtDay.format(e.startDate)}</span>
                  <span className="text-[11px] font-semibold uppercase">{fmtMon.format(e.startDate)}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="line-clamp-2 leading-snug font-semibold">{e.title}</div>
                  <div className="truncate text-[13px] text-v2-muted">{[e.venue ?? e.city, fmtTime.format(e.startDate)].filter(Boolean).join(' · ')}</div>
                </div>
                <Link href={`/events/${e.id}`} className="inline-flex min-h-11 items-center rounded-[10px] border border-[#cbd3e3] px-3.5 text-sm font-semibold">RSVP</Link>
              </div>
            ))}
        </div>
        )}
        {d.latestJobs.length > 0 && (
        <div className="v2-card min-w-0">
          <div className="flex items-center justify-between border-b border-v2-line p-5">
            <h2 className="v2-head text-xl font-bold">Latest jobs</h2>
            <Link href="/jobs" className="inline-flex min-h-11 items-center text-sm font-semibold text-v2-brand">All jobs →</Link>
          </div>
          {d.latestJobs.map((j) => (
              <Link key={j.id} href={`/jobs/${j.id}`} className="flex min-h-11 flex-col gap-1 border-b border-v2-line p-4 last:border-0 hover:bg-v2-ground">
                <span className="font-semibold">{j.title}</span>
                <span className="flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-v2-green-tint px-2.5 py-0.5 font-semibold text-v2-green">{JOB_TYPE_LABEL[j.type] ?? j.type}</span>
                  <span className="rounded-full bg-v2-ground px-2.5 py-0.5 text-v2-muted">{j.area}</span>
                </span>
              </Link>
            ))}
        </div>
        )}
      </section>
      )}

      {d.featured.length > 0 && (
      <section className="v2-wrap pb-12">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="v2-head text-[28px] font-bold">Featured in the community</h2>
            <p className="text-v2-muted">Verified clinics, restaurants and services</p>
          </div>
          <Link href="/business-directory" className="inline-flex min-h-11 items-center font-semibold text-v2-brand">See all businesses →</Link>
        </div>
                  <div className="grid gap-5 md:grid-cols-3">
            {d.featured.map((f) => <BusinessCard key={f.id} r={f} now={now} />)}
          </div>
      </section>
      )}

      {d.guides.length > 0 && (
        <section className="v2-wrap pb-12">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
            <h2 className="v2-head text-[28px] font-bold">Guides for living in Abu Dhabi</h2>
            <Link href="/info" className="inline-flex min-h-11 items-center font-semibold text-v2-brand">Open Info Hub →</Link>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {d.guides.map((g) => (
              <Link key={g.id} href={`/info/${g.category}/${g.slug}`} className="v2-card flex flex-col gap-2 p-5 transition-shadow hover:shadow-md">
                <span className="text-[13px] font-semibold text-v2-teal">{INFO_CATEGORIES.find((c) => c.slug === g.category)?.label ?? 'Guide'}</span>
                <h3 className="v2-head text-lg leading-snug font-bold">{g.title}</h3>
                {g.summary && <p className="line-clamp-2 text-sm text-v2-muted">{g.summary}</p>}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="v2-wrap pb-12">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-2xl bg-v2-green p-8 text-white md:p-10">
          <div className="max-w-xl">
            <h2 className="v2-head text-2xl font-bold md:text-[28px]">Own a business in Abu Dhabi?</h2>
            <p className="mt-2 text-white">Get found by the Malayalee community, post jobs, and answer quote requests — free to list.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/business-register" className="inline-flex min-h-11 items-center rounded-[10px] bg-white px-5 text-sm font-semibold text-v2-green">Register your business</Link>
            <Link href="/advertise" className="inline-flex min-h-11 items-center rounded-[10px] border border-white/50 px-5 text-sm font-semibold text-white">How it works</Link>
          </div>
        </div>
      </section>

      <section className="v2-wrap pb-14">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[['Verified listings', 'Checked by volunteers'], ['Community-run', 'By Malayalees, for Malayalees'], ['Abu Dhabi focused', 'City, Mussafah, Al Ain & more'], ['Free to join', 'No fees for members']].map(([a, b]) => (
            <div key={a} className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-v2-green-tint text-v2-green"><Check className="size-5" aria-hidden="true" /></span>
              <div>
                <div className="text-sm font-semibold">{a}</div>
                <div className="text-[13px] text-v2-muted">{b}</div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
