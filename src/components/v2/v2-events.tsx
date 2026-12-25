import Link from 'next/link';
import { CalendarDays, MapPin } from 'lucide-react';
import { getEvents, EVENT_CATS } from '@/components/v2/jobs-events-data';
import { v2FontVars } from '@/components/v2/fonts';

const CAT: Record<string, string> = { cultural: 'Cultural', religious: 'Religious', social: 'Social', educational: 'Educational', sports: 'Sports', charity: 'Charity', other: 'Other' };
const TZ = 'Asia/Dubai';
const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: TZ, ...o });
const f = { day: fmt({ day: '2-digit' }), mon: fmt({ month: 'short' }), long: fmt({ weekday: 'long', day: 'numeric', month: 'long' }), time: fmt({ hour: 'numeric', minute: '2-digit' }) };
const isOnam = (e: { title: string; tags: string[] | null }) => /onam|ഓണം/i.test(`${e.title} ${(e.tags ?? []).join(' ')}`);
const price = (e: { isFree: boolean; priceAmount: string | null; priceCurrency: string | null }) => (e.isFree ? 'Free' : e.priceAmount ? `${e.priceCurrency ?? 'AED'} ${Number(e.priceAmount).toLocaleString('en-US')}` : null);
const gcal = (e: { title: string; startDate: Date; endDate: Date; venue: string | null }) => {
  const z = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(e.title)}&dates=${z(e.startDate)}/${z(e.endDate)}${e.venue ? `&location=${encodeURIComponent(e.venue)}` : ''}`;
};

export async function V2Events({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const d = await getEvents(searchParams);
  const btn = 'inline-flex min-h-11 items-center justify-center rounded-[10px] px-4 text-sm font-semibold';
  const n = new Map(d.catCounts.map((c) => [c.category as string, c.n]));
  const allN = d.catCounts.reduce((s, c) => s + c.n, 0);
  const pages = Math.max(1, Math.ceil(d.total / 9));
  const href = (cat?: string, page?: number) => {
    const q = new URLSearchParams();
    if (cat) q.set('category', cat);
    if (page && page > 1) q.set('page', String(page));
    const s = q.toString();
    return `/events${s ? `?${s}` : ''}`;
  };
  const feat = !d.category && d.page === 1 ? d.featured : null;

  return (
    <main id="main-content" className={`${v2FontVars} flex-1 bg-v2-ground text-v2-ink`}>
      <section className="v2-wrap py-10">
        <h1 className="v2-head text-[30px] font-extrabold md:text-4xl">Community events</h1>
        <p className="mt-1 text-v2-muted">Celebrations, meetups and programmes across Abu Dhabi.</p>

        {feat && (
          <article className="mt-6 flex flex-wrap overflow-hidden rounded-2xl bg-v2-navy text-white">
            {isOnam(feat) && (
              <div aria-hidden="true" className="relative hidden min-h-[200px] flex-1 basis-[260px] items-center justify-center overflow-hidden bg-v2-gold/20 md:flex">
                <span className="absolute -left-6 -top-6 size-28 rounded-full bg-v2-gold/40" /><span className="absolute -bottom-8 right-6 size-36 rounded-full bg-white/10" />
                <span className="v2-ml relative text-5xl text-v2-gold">ഓണം</span>
              </div>
            )}
            <div className="flex flex-1 basis-[380px] flex-col gap-3 p-7">
              <span className="text-xs font-bold uppercase tracking-wide text-v2-gold">Featured event</span>
              <h2 className="v2-head text-2xl font-bold">{feat.title}</h2>
              <div className="flex flex-col gap-1.5 text-sm text-[#c7d0e6]">
                <span className="flex items-center gap-2"><CalendarDays className="size-4" aria-hidden="true" />{f.long.format(feat.startDate)} · {f.time.format(feat.startDate)}</span>
                {(feat.venue || feat.city) && <span className="flex items-center gap-2"><MapPin className="size-4" aria-hidden="true" />{[feat.venue, feat.city].filter(Boolean).join(', ')}</span>}
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <Link href={`/events/${feat.id}`} className={`${btn} bg-white text-v2-navy`}>RSVP</Link>
                <a href={gcal(feat)} rel="noopener noreferrer" className={`${btn} border border-white/40 text-white`}>Add to calendar</a>
              </div>
            </div>
          </article>
        )}

        {searchParams.submitted && <p role="status" className="mt-6 rounded-xl bg-v2-green-tint p-4 font-semibold text-v2-green">Thank you. We have your event. It appears here after our team has checked it.</p>}
        <div role="group" aria-label="Filter events" className="mt-6 flex flex-wrap gap-2">
          <Link href={href()} aria-current={!d.category ? "true" : undefined} className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold ${!d.category ? 'bg-v2-ink text-white' : 'border border-v2-line bg-white'}`}>All{allN > 0 ? ` (${allN})` : ''}</Link>
          {EVENT_CATS.filter((c) => n.get(c)).map((c) => (
            <Link key={c} href={href(d.category === c ? undefined : c)} aria-current={d.category === c ? "true" : undefined} className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold ${d.category === c ? 'bg-v2-ink text-white' : 'border border-v2-line bg-white'}`}>{CAT[c]} ({n.get(c)})</Link>
          ))}
        </div>
      </section>

      <section className="v2-wrap pb-8">
        {d.rows.length === 0 ? (
          <div className="v2-card flex flex-col items-center gap-3 p-10 text-center">
            <h2 className="v2-head text-xl font-bold">{d.category ? 'No events in this category' : 'No upcoming events yet'}</h2>
            <p className="max-w-md text-v2-muted">{d.category ? 'Try another category, or clear the filter.' : 'Community events will appear here as soon as they are scheduled.'}</p>
            {d.category && <Link href="/events" className={`${btn} bg-v2-brand text-white`}>Clear filters</Link>}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {d.rows.map((e) => (
              <article key={e.id} className="v2-card flex flex-col overflow-hidden">
                <div className="flex items-center justify-between bg-v2-gold-tint p-4">
                  <div className="grid size-14 place-items-center rounded-xl bg-white text-center leading-tight text-[#8A5A00]"><span className="v2-head text-lg font-bold">{f.day.format(e.startDate)}</span><span className="text-[11px] font-semibold uppercase">{f.mon.format(e.startDate)}</span></div>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#8A5A00]">{CAT[e.category] ?? 'Event'}</span>
                </div>
                <div className="flex flex-1 flex-col gap-1.5 p-5">
                  <h3 className="v2-head text-lg font-bold">{e.title}</h3>
                  {e.organisation && <span className="text-sm font-semibold text-[#4a3d8f]">By {e.organisation}</span>}
                  <span className="text-sm text-v2-muted">{[e.venue ?? e.city, f.time.format(e.startDate)].filter(Boolean).join(' · ')}</span>
                  {price(e) && <span className="text-sm font-semibold text-v2-green">{price(e)}</span>}
                  <Link href={`/events/${e.id}`} className="mt-auto inline-flex min-h-11 items-center font-semibold text-v2-brand">View details →</Link>
                </div>
              </article>
            ))}
          </div>
        )}
        {pages > 1 && (
          <nav aria-label="Pagination" className="mt-6 flex flex-wrap items-center justify-center gap-2">
            {d.page > 1 && <Link href={href(d.category, d.page - 1)} className={`${btn} border border-v2-line bg-white`}>← Previous</Link>}
            <span className="px-3 text-sm text-v2-muted">Page {d.page} of {pages}</span>
            {d.page < pages && <Link href={href(d.category, d.page + 1)} className={`${btn} border border-v2-line bg-white`}>Next →</Link>}
          </nav>
        )}
      </section>

      <section className="v2-wrap pb-12">
        <div className="v2-card flex flex-wrap items-center gap-5 p-7">
          <span aria-hidden="true" className="grid size-14 place-items-center rounded-2xl bg-[#E6F0FF] text-v2-brand"><CalendarDays className="size-7" /></span>
          <div className="flex-1 basis-[260px]"><h2 className="v2-head text-xl font-bold">Organising something for the community?</h2><p className="mt-1 text-v2-muted">List your association meeting, cultural programme or workshop. Free, and reviewed within a day.</p></div>
          <Link href="/register-organisation" className={`${btn} border border-v2-line bg-white`}>Register your organisation</Link>
          <Link href="/events/new" className={`${btn} bg-v2-brand text-white hover:bg-v2-brand-hover`}>Submit an event</Link>
        </div>
      </section>
    </main>
  );
}
