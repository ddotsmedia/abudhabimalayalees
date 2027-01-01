import { JsonLd } from '@/components/seo/json-ld';
import { PageFaq } from '@/components/seo/page-faq';
import Link from 'next/link';
import { and, eq, gte } from 'drizzle-orm';
import { ArrowRight, BadgeCheck, Building2, CalendarDays, MessageCircleQuestion } from 'lucide-react';
import { pageMetadata } from '@/lib/page-metadata';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { AssociationFinder } from '@/components/community/association-finder';
import { ASSOCIATIONS, CHECKED_ON, EMBASSY_LIST, INTERESTS } from '@/lib/associations';
import { OrganisationCard } from '@/components/community/organisation-card';
import { publicOrganisations } from '@/lib/organisations';
import { db } from '@/server/db';
import { events } from '@/server/db/schema';

export const metadata = pageMetadata({
  title: 'Kerala and Indian Associations in Abu Dhabi',
  description: 'Registered Indian associations in Abu Dhabi and Al Ain, including Kerala Social Center and Abu Dhabi Malayalee Samajam: activities, phone numbers, maps and websites.',
  path: '/associations',
});
export const dynamic = 'force-dynamic';

const part = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dubai', ...o });
const DAY = part({ day: '2-digit' });
const MONTH = part({ month: 'short' });
const TIME = part({ weekday: 'long', hour: 'numeric', minute: '2-digit' });

/** The associations as a list, so search engines and AI assistants can name each with its phone and website. */
const associationList = () => ({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Indian associations in Abu Dhabi and Al Ain',
  itemListElement: ASSOCIATIONS.map((a, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    item: {
      '@type': 'Organization',
      name: a.name,
      alternateName: a.short,
      description: a.about,
      telephone: a.phones[0],
      ...(a.website ? { url: a.website } : {}),
      address: { '@type': 'PostalAddress', addressLocality: a.city, addressCountry: 'AE' },
    },
  })),
});

export default async function AssociationsPage() {
  const registered = await publicOrganisations().catch(() => []);
  const next = await db
    .select({ id: events.id, title: events.title, startDate: events.startDate, venue: events.venue })
    .from(events)
    .where(and(eq(events.status, 'published'), gte(events.endDate, new Date())))
    .orderBy(events.startDate)
    .limit(3)
    .catch(() => []);
  const facts = [
    [ASSOCIATIONS.length, 'associations'],
    [new Set(ASSOCIATIONS.map((a) => a.city)).size, 'cities'],
    [Object.keys(INTERESTS).length, 'kinds of activity'],
  ];
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background text-foreground">
        <section className="relative overflow-hidden bg-[#04042b] text-white">
          <svg aria-hidden="true" viewBox="0 0 600 400" preserveAspectRatio="xMaxYMid slice" className="absolute inset-0 size-full opacity-60">
            <g fill="none" stroke="#f2c14e" strokeOpacity=".35" strokeWidth="2">
              {[60, 95, 130, 165, 200].map((r) => <circle key={r} cx="520" cy="210" r={r} strokeDasharray={r % 2 ? '10 8' : undefined} />)}
            </g>
            <g fill="#f2c14e" fillOpacity=".5">
              {Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2; return <ellipse key={i} cx={(520 + Math.cos(t) * 112).toFixed(1)} cy={(210 + Math.sin(t) * 112).toFixed(1)} rx="11" ry="4" transform={`rotate(${i * 15} ${(520 + Math.cos(t) * 112).toFixed(1)} ${(210 + Math.sin(t) * 112).toFixed(1)})`} />; })}
            </g>
          </svg>
          <div className="relative mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <p lang="ml" className="font-semibold text-[#f2c14e]">അബുദാബിയിലെ മലയാളി, ഇന്ത്യൻ സംഘടനകൾ</p>
            <h1 className="mt-3 max-w-2xl font-heading text-3xl leading-tight font-bold sm:text-5xl">Kerala and Indian associations</h1>
            <p className="mt-4 max-w-xl text-lg text-[#d5daf0]">Find a place for arts, sports, books, festivals and friends. The six below are on the Embassy of India&apos;s list of registered associations.</p>
            <Link href="/register-organisation" className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#f2b33d] px-6 font-semibold text-[#1b1b3a] hover:bg-[#e5a52c]"><Building2 className="size-5" aria-hidden="true" /> Register your organisation</Link>
            <dl className="mt-8 grid max-w-xl grid-cols-3 gap-2 sm:gap-3">
              {facts.map(([n, label]) => (
                <div key={label} className="flex flex-col-reverse justify-end rounded-2xl border border-white/15 bg-[#10103d] p-3 sm:p-4">
                  <dt className="text-sm text-[#c9d0ec]">{label}</dt>
                  <dd className="font-heading text-3xl font-bold text-[#f2c14e]">{n}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
          <AssociationFinder />

          {registered.length > 0 && (
            <section className="mt-14" aria-labelledby="registered-organisations">
              <h2 id="registered-organisations" className="font-heading text-2xl font-semibold">Organisations on our website</h2>
              <p className="mt-1 text-text-secondary">They registered here themselves, and our team checked the details. They are not part of the Embassy&apos;s list.</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{registered.map((o) => <OrganisationCard key={o.id} o={o} />)}</div>
            </section>
          )}

          <section className="mt-14" aria-labelledby="association-events">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 id="association-events" className="font-heading text-2xl font-semibold">Coming community events</h2>
              <Link href="/events" className="inline-flex min-h-11 items-center gap-1 font-semibold text-[#1f4fd8]">All events <ArrowRight className="size-4" aria-hidden="true" /></Link>
            </div>
            {next.length > 0 ? (
              <ul className="mt-4 grid gap-3 md:grid-cols-3">
                {next.map((e) => (
                  <li key={e.id}>
                    <Link href={`/events/${e.id}`} className="flex h-full items-start gap-4 rounded-2xl border border-border bg-card p-4 hover:border-[#1f4fd8]">
                      <span className="flex size-14 shrink-0 flex-col items-center justify-center rounded-xl bg-[#e6eeff] leading-none text-[#1f4fd8]"><span className="text-xl font-bold">{DAY.format(e.startDate)}</span><span className="mt-1 text-xs font-semibold">{MONTH.format(e.startDate)}</span></span>
                      <span className="min-w-0"><span className="block font-semibold break-words">{e.title}</span><span className="mt-1 block text-sm text-text-secondary">{TIME.format(e.startDate)}{e.venue ? `, ${e.venue}` : ''}</span></span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 flex items-center gap-3 rounded-2xl border border-border bg-card p-5 text-text-secondary"><CalendarDays className="size-5 shrink-0" aria-hidden="true" /> No events are listed now. Call an association to ask about its programmes.</p>
            )}
          </section>

          <section className="mt-10 grid gap-4 md:grid-cols-2" aria-label="For associations">
            <div className="flex flex-col items-start gap-3 rounded-3xl bg-[#0b6b3a] p-6 text-white sm:p-8">
              <Building2 className="size-8" aria-hidden="true" />
              <h2 className="font-heading text-xl font-bold">Do you run an organisation?</h2>
              <p>Register it for free, get your own page and post your events. We check everything before it appears.</p>
              <div className="mt-1 flex flex-wrap gap-2">
                <Link href="/register-organisation" className="inline-flex min-h-11 items-center rounded-xl bg-white px-5 font-semibold text-[#0b6b3a]">Register your organisation</Link>
                <Link href="/events/new" className="inline-flex min-h-11 items-center rounded-xl border border-white/60 px-5 font-semibold text-white">Submit an event</Link>
              </div>
            </div>
            <div className="flex flex-col items-start gap-3 rounded-3xl border border-[#f2c14e] bg-[#fff8e1] p-6 text-[#4a3500] sm:p-8">
              <MessageCircleQuestion className="size-8" aria-hidden="true" />
              <h2 className="font-heading text-xl font-bold">Is something wrong or old here?</h2>
              <p>Tell us and we will check it.</p>
              <a href="tel:+971558984588" className="mt-1 inline-flex min-h-11 items-center rounded-xl bg-[#04042b] px-5 font-semibold text-white">📞 +971 55 898 4588</a>
            </div>
          </section>

          <p className="mt-10 flex items-start gap-2 text-sm text-text-secondary">
            <BadgeCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              Names, phone numbers and emails: <a href={EMBASSY_LIST} target="_blank" rel="noopener noreferrer" className="underline">Embassy of India, Abu Dhabi</a>. Last checked: {CHECKED_ON}. Activities can change, so call before you go.
              Abudhabi Malayalees is a separate community and does not represent these associations.
            </span>
          </p>
        </div>
        <PageFaq page="associations" />
        <JsonLd build={associationList} />
      </main>
      <SiteFooter />
    </>
  );
}
