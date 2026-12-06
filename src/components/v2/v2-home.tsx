import Link from 'next/link';
import { Briefcase, CalendarDays, Check, Newspaper, Search, Stethoscope, Store, Tag, UtensilsCrossed, type LucideIcon } from 'lucide-react';
import { getHomeData } from '@/components/v2/home-data';
import { v2FontVars } from '@/components/v2/fonts';

const CATEGORY_LABEL: Record<string, string> = {
  restaurant: 'Restaurant', grocery: 'Grocery', medical: 'Healthcare', travel: 'Travel', catering: 'Catering', typing: 'Typing & PRO',
  salon: 'Salon', retail: 'Retail', services: 'Services', education: 'Education', realestate: 'Real estate', automotive: 'Automotive', finance: 'Finance', other: 'Business',
};
const JOB_TYPE_LABEL: Record<string, string> = { full_time: 'Full-time', part_time: 'Part-time', contract: 'Contract', internship: 'Internship', freelance: 'Freelance' };
const tint = (i: number) => [{ bg: '#E6F0FF', fg: '#1F4FD8' }, { bg: '#FFECE6', fg: '#B4421C' }, { bg: '#F1EBFF', fg: '#6D3FD6' }][i % 3];

function Tile({ href, name, sub, count, Icon, bg, fg }: { href: string; name: string; sub: string; count: number; Icon: LucideIcon; bg: string; fg: string }) {
  return (
    <Link href={href} className="v2-card flex min-h-11 flex-col gap-2 p-5 transition-shadow hover:shadow-md">
      <span className="grid size-11 place-items-center rounded-xl" style={{ background: bg, color: fg }}>
        <Icon className="size-[22px]" strokeWidth={1.8} aria-hidden="true" />
      </span>
      <span className="v2-head text-base font-bold text-v2-ink">{name}</span>
      <span className="text-[13px] text-v2-muted">{count > 0 ? `${count} listed` : sub}</span>
    </Link>
  );
}

function Empty({ text, href, cta }: { text: string; href: string; cta: string }) {
  return (
    <div className="flex flex-col items-start gap-2 p-6 text-sm text-v2-muted">
      <p>{text}</p>
      <Link href={href} className="inline-flex min-h-11 items-center font-semibold text-v2-brand">{cta} →</Link>
    </div>
  );
}

export async function V2Home() {
  const d = await getHomeData();
  const fmtDay = new Intl.DateTimeFormat('en-GB', { day: '2-digit', timeZone: 'Asia/Dubai' });
  const fmtMon = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'Asia/Dubai' });
  const fmtTime = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Dubai' });

  return (
    <main id="main-content" className={`${v2FontVars} flex-1 bg-v2-ground text-v2-ink`}>
      <section className="overflow-hidden bg-v2-navy text-white">
        <div className="v2-wrap flex flex-wrap items-center gap-12 py-12 md:py-[72px]">
          <div className="flex flex-1 basis-[520px] flex-col gap-[22px]">
            <span className="v2-ml text-lg text-v2-gold">അബുദാബി മലയാളികൾ</span>
            <h1 className="v2-head text-[34px] font-extrabold leading-[1.1] md:text-[54px]">Everything Malayalees need in Abu Dhabi, in one place</h1>
            <p className="max-w-[560px] text-lg leading-relaxed text-[#c7d0e6]">Find job openings, trusted businesses, community events and news — all in one place.</p>
            <form action="/business-directory" method="get" className="flex max-w-[640px] flex-wrap gap-2 rounded-2xl bg-white p-2">
              <label className="flex min-h-11 flex-1 basis-[200px] items-center gap-2 px-3 text-v2-muted">
                <Search className="size-[22px]" aria-hidden="true" />
                <span className="sr-only">Search</span>
                <input name="search" type="search" placeholder="Search jobs, businesses, restaurants…" className="w-full bg-transparent text-[15px] text-v2-ink outline-none placeholder:text-v2-muted" />
              </label>
              {d.areas.length > 0 && (
                <select name="area" aria-label="Area" className="min-h-11 rounded-lg border border-v2-line bg-white px-3 text-sm text-v2-ink">
                  <option value="">All Abu Dhabi</option>
                  {d.areas.map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              )}
              <button type="submit" className="min-h-11 rounded-[10px] bg-v2-brand px-6 text-sm font-semibold text-white hover:bg-v2-brand-hover">Search</button>
            </form>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-[#9fb0d6]">Popular:</span>
              {[['Malayali doctors', '/business-directory?category=healthcare'], ['Kerala restaurants', '/business-directory?category=restaurant'], ['Nursing jobs', '/jobs?search=nursing']].map(([l, h]) => (
                <Link key={h} href={h} className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-3.5 text-white hover:bg-white/10">{l}</Link>
              ))}
            </div>
          </div>
          {/* abstract skyline (decorative) */}
          <div aria-hidden="true" className="hidden h-[260px] flex-1 basis-[320px] items-end justify-center gap-2 md:flex">
            {[120, 190, 150, 240, 170, 210, 130, 180, 100, 150].map((h, i) => (
              <div key={i} className="w-6 rounded-t-md" style={{ height: h, background: i % 3 === 0 ? '#F2B33D' : 'rgba(255,255,255,0.14)' }} />
            ))}
          </div>
        </div>
      </section>

      <section className="v2-wrap py-12">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-7">
          <Tile href="/business-directory?category=healthcare" name="Doctors" sub="Clinics by specialty" count={d.counts.doctors} Icon={Stethoscope} bg="#E6F0FF" fg="#1F4FD8" />
          <Tile href="/jobs" name="Jobs" sub="Hiring in Abu Dhabi" count={d.counts.jobs} Icon={Briefcase} bg="#E7F5EE" fg="#0E7A53" />
          <Tile href="/business-directory" name="Businesses" sub="Shops & services" count={d.counts.businesses} Icon={Store} bg="#F1EBFF" fg="#6D3FD6" />
          <Tile href="/events" name="Events" sub="Onam, meetups & more" count={d.counts.events} Icon={CalendarDays} bg="#FFF4DC" fg="#8A5A00" />
          <Tile href="/business-directory?category=restaurant" name="Restaurants" sub="Kerala food nearby" count={d.counts.restaurants} Icon={UtensilsCrossed} bg="#FFECE6" fg="#B4421C" />
          <Tile href="/classifieds" name="Classifieds" sub="Buy, sell, rent" count={d.counts.classifieds} Icon={Tag} bg="#E3F6F8" fg="#0B6E7A" />
          <Tile href="/news" name="News" sub="Community updates" count={d.counts.news} Icon={Newspaper} bg="#EEF1F6" fg="#334155" />
        </div>
      </section>

      <section className="v2-wrap pb-12">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="v2-head text-[28px] font-bold">Featured in the community</h2>
            <p className="text-v2-muted">Verified clinics, restaurants and services</p>
          </div>
          <Link href="/business-directory" className="inline-flex min-h-11 items-center font-semibold text-v2-brand">See all businesses →</Link>
        </div>
        {d.featured.length === 0 ? (
          <div className="v2-card"><Empty text="No featured businesses yet." href="/business-register" cta="Register your business" /></div>
        ) : (
          <div className="grid gap-5 md:grid-cols-3">
            {d.featured.map((f, i) => {
              const t = tint(i);
              const wa = f.whatsapp?.replace(/\D/g, '');
              return (
                <article key={f.id} className="v2-card overflow-hidden">
                  <div className="relative grid h-[120px] place-items-center" style={{ background: t.bg, color: t.fg }}>
                    <Store className="size-10" strokeWidth={1.6} aria-hidden="true" />
                    {f.verified && <span className="absolute right-3 top-3 rounded-full bg-v2-green-tint px-2.5 py-1 text-xs font-semibold text-v2-green">✓ Verified</span>}
                  </div>
                  <div className="flex flex-col gap-1.5 p-5">
                    <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: t.fg }}>{CATEGORY_LABEL[f.category] ?? 'Business'}</span>
                    <h3 className="v2-head text-lg font-bold">{f.name}</h3>
                    <span className="text-sm text-v2-muted">{[f.area, f.emirate].filter(Boolean).join(', ')}</span>
                    <div className="mt-3 flex gap-2">
                      <Link href={`/business-directory/${f.id}`} className="inline-flex min-h-11 items-center rounded-[10px] bg-v2-brand px-4 text-sm font-semibold text-white hover:bg-v2-brand-hover">View</Link>
                      {wa && <a href={`https://wa.me/${wa}`} className="inline-flex min-h-11 items-center rounded-[10px] border border-[#cbd3e3] px-4 text-sm font-semibold text-v2-ink">WhatsApp</a>}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="v2-wrap grid gap-5 pb-12 md:grid-cols-2">
        <div className="v2-card">
          <div className="flex items-center justify-between border-b border-v2-line p-5">
            <h2 className="v2-head text-xl font-bold">Upcoming events</h2>
            <Link href="/events" className="inline-flex min-h-11 items-center text-sm font-semibold text-v2-brand">All events →</Link>
          </div>
          {d.upcoming.length === 0 ? (
            <Empty text="No upcoming events yet." href="/events" cta="Browse events" />
          ) : (
            d.upcoming.map((e) => (
              <div key={e.id} className="flex items-center gap-4 border-b border-v2-line p-4 last:border-0">
                <div className="grid size-14 shrink-0 place-items-center rounded-xl bg-v2-gold-tint text-center leading-tight text-[#8A5A00]">
                  <span className="v2-head text-lg font-bold">{fmtDay.format(e.startDate)}</span>
                  <span className="text-[11px] font-semibold uppercase">{fmtMon.format(e.startDate)}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{e.title}</div>
                  <div className="truncate text-[13px] text-v2-muted">{[e.venue ?? e.city, fmtTime.format(e.startDate)].filter(Boolean).join(' · ')}</div>
                </div>
                <Link href={`/events/${e.id}`} className="inline-flex min-h-11 items-center rounded-[10px] border border-[#cbd3e3] px-3.5 text-sm font-semibold">RSVP</Link>
              </div>
            ))
          )}
        </div>
        <div className="v2-card">
          <div className="flex items-center justify-between border-b border-v2-line p-5">
            <h2 className="v2-head text-xl font-bold">Latest jobs</h2>
            <Link href="/jobs" className="inline-flex min-h-11 items-center text-sm font-semibold text-v2-brand">All jobs →</Link>
          </div>
          {d.latestJobs.length === 0 ? (
            <Empty text="No jobs posted yet." href="/jobs/new" cta="Post a job" />
          ) : (
            d.latestJobs.map((j) => (
              <Link key={j.id} href={`/jobs/${j.id}`} className="flex min-h-11 flex-col gap-1 border-b border-v2-line p-4 last:border-0 hover:bg-v2-ground">
                <span className="font-semibold">{j.title}</span>
                <span className="flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-v2-green-tint px-2.5 py-0.5 font-semibold text-v2-green">{JOB_TYPE_LABEL[j.type] ?? j.type}</span>
                  <span className="rounded-full bg-v2-ground px-2.5 py-0.5 text-v2-muted">{j.area}</span>
                </span>
              </Link>
            ))
          )}
        </div>
      </section>

      <section className="v2-wrap pb-12">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-2xl bg-v2-green p-8 text-white md:p-10">
          <div className="max-w-xl">
            <h2 className="v2-head text-2xl font-bold md:text-[28px]">Own a business in Abu Dhabi?</h2>
            <p className="mt-2 text-[#d6f0e4]">Get found by the Malayalee community, post jobs, and answer quote requests — free to list.</p>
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
