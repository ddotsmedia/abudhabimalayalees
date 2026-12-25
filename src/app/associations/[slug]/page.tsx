import { cache } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CalendarDays, Globe, Mail, MapPin, Phone } from 'lucide-react';
import { pageMetadata } from '@/lib/page-metadata';
import { publicOrganisation } from '@/lib/organisations';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { ShareButton } from '@/components/ui/share-button';
import { initials, organisationColors } from '@/components/community/organisation-card';

const load = cache(publicOrganisation);
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const o = await load(slug);
  if (!o) return { title: 'Organisation not found | Abudhabi Malayalees', robots: { index: false } };
  return pageMetadata({ title: o.name, description: o.about.replace(/\s+/g, ' ').slice(0, 155), path: `/associations/${o.slug}` });
}

const part = (f: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dubai', ...f });
const DAY = part({ day: '2-digit' });
const MONTH = part({ month: 'short' });
const TIME = part({ weekday: 'long', hour: 'numeric', minute: '2-digit' });
const LINK = 'inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-4 font-semibold break-all text-foreground hover:border-[#1f4fd8] hover:text-[#1f4fd8]';

export default async function OrganisationPage({ params }: Props) {
  const o = await load((await params).slug);
  if (!o) notFound();
  const [from, to] = organisationColors(o.name);
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background text-foreground">
        <section className="text-white" style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}>
          <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
            <Link href="/associations" className="inline-flex min-h-11 items-center gap-1.5 font-medium text-white underline-offset-4 hover:underline"><ArrowLeft className="size-4" aria-hidden="true" /> All associations</Link>
            <div className="mt-4 flex flex-wrap items-center gap-5">
              <span aria-hidden="true" className="flex size-20 shrink-0 items-center justify-center rounded-2xl border border-white/30 bg-white/15 text-2xl font-extrabold">{initials(o.name)}</span>
              <div className="min-w-0 flex-1 basis-60">
                <h1 className="font-heading text-3xl leading-tight font-bold break-words sm:text-4xl">{o.name}</h1>
                <p className="mt-2 flex flex-wrap items-center gap-2 text-sm font-medium"><span className="rounded-full bg-black/25 px-3 py-1">{o.kind}</span><span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-3 py-1"><MapPin className="size-3.5" aria-hidden="true" /> {o.area}</span></p>
              </div>
            </div>
          </div>
        </section>
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-10 px-4 py-8 sm:px-6 sm:py-12">
          <section aria-label="About">
            <p className="max-w-2xl text-lg leading-relaxed break-words whitespace-pre-line">{o.about}</p>
            <div className="mt-6 flex flex-wrap items-center gap-2">
              {o.phone && <a href={`tel:${o.phone}`} className={LINK}><Phone className="size-4 shrink-0" aria-hidden="true" /> {o.phone}</a>}
              {o.email && <a href={`mailto:${o.email}`} className={LINK}><Mail className="size-4 shrink-0" aria-hidden="true" /> {o.email}</a>}
              {o.website && <a href={o.website} target="_blank" rel="noopener noreferrer nofollow" className={LINK}><Globe className="size-4 shrink-0" aria-hidden="true" /> Website</a>}
              <ShareButton url={`https://abudhabimalayalees.com/associations/${o.slug}`} title={o.name} />
            </div>
          </section>
          <section aria-labelledby="organisation-events">
            <h2 id="organisation-events" className="font-heading text-2xl font-semibold">Coming events</h2>
            {o.events.length === 0 ? (
              <p className="mt-4 flex items-center gap-3 rounded-2xl border border-border bg-card p-5 text-text-secondary"><CalendarDays className="size-5 shrink-0" aria-hidden="true" /> No events are listed now.</p>
            ) : (
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {o.events.map((e) => (
                  <li key={e.id}>
                    <Link href={`/events/${e.id}`} className="flex h-full items-start gap-4 rounded-2xl border border-border bg-card p-4 hover:border-[#1f4fd8]">
                      <span className="flex size-14 shrink-0 flex-col items-center justify-center rounded-xl bg-[#e6eeff] leading-none text-[#1f4fd8]"><span className="text-xl font-bold">{DAY.format(e.startDate)}</span><span className="mt-1 text-xs font-semibold">{MONTH.format(e.startDate)}</span></span>
                      <span className="min-w-0"><span className="block font-semibold break-words">{e.title}</span><span className="mt-1 block text-sm text-text-secondary">{TIME.format(e.startDate)}{e.venue ? `, ${e.venue}` : ''}</span></span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <p className="text-sm text-text-secondary">This organisation registered itself on our website. Abudhabi Malayalees is a separate community and does not run it. <Link href="/contact" className="underline">Tell us if something is wrong</Link>.</p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
