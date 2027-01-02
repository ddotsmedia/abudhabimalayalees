import Link from 'next/link';
import { BadgeCheck, ExternalLink, HeartHandshake, IdCard, MapPin, PhoneCall } from 'lucide-react';
import { pageMetadata } from '@/lib/page-metadata';
import { getServerCaller } from '@/lib/trpc/server';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { PartnerForm } from '@/components/partners/partner-form';

export const metadata = pageMetadata({
  title: 'Our Support Partners',
  description: 'Companies in Abu Dhabi that support the Abudhabi Malayalees community, and how your company can join them, free.',
  path: '/partners',
});

export const dynamic = 'force-dynamic';

const TINTS = ['bg-[#e6eeff] text-[#1f4fd8]', 'bg-[#e3f5ea] text-[#0b6b3a]', 'bg-[#ece9fb] text-[#4a3d8f]', 'bg-[#fdeae2] text-[#a33a12]'];
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => [...w][0].toUpperCase()).join('');
const PROGRAMS = [
  { Icon: BadgeCheck, title: 'Member discount', text: 'For all Abudhabi Malayalees members. They show their digital membership card at your shop. The QR code on it opens our website, which shows only "Valid" or "Not valid".' },
  { Icon: IdCard, title: 'Privilege card discount', text: 'For families who hold the privilege card. You choose the discount and the conditions. Our team explains the details when we call you.' },
];
const STEPS = [
  ['Send the form', 'It takes about two minutes.'],
  ['We call you', 'Our team agrees the discount and the conditions with you.'],
  ['Your company goes online', 'It is shown on this page as our support partner, with your area and website.'],
];
const RULES = [
  'Taking part is free. There is no fee for the company or for the member.',
  'You decide the discount, the conditions and the last day.',
  'Your offer and your contact person are not public. Only our team sees them.',
  'You can change or stop your offer at any time. Just tell us.',
  'We never give our members\' details to companies.',
  'Your company is responsible for giving the discount that it promised.',
];

export default async function PartnersPage() {
  const companies = await (await getServerCaller()).offers.companies();
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <section className="bg-[#04042b] py-12 text-white sm:py-16">
          <div className="mx-auto w-full max-w-5xl px-4 sm:px-6">
            <p lang="ml" className="font-semibold text-[#f2c14e]">നമ്മുടെ കൂട്ടായ്മയെ പിന്തുണയ്ക്കുന്നവർ</p>
            <h1 className="mt-3 max-w-3xl font-heading text-3xl leading-tight font-bold sm:text-5xl">Our support partners</h1>
            <p className="mt-4 max-w-2xl text-lg text-[#c9d0ec]">Companies that support our community in Abu Dhabi. Free to join for shops, restaurants, clinics, schools and services.</p>
            <a href="#apply" className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#f2b33d] px-6 font-semibold text-[#1b1b3a] hover:bg-[#e5a52c]"><HeartHandshake className="size-5" aria-hidden="true" /> Become a support partner</a>
          </div>
        </section>

        <div className="mx-auto w-full max-w-5xl px-4 py-10 text-foreground sm:px-6 sm:py-14">
          <h2 className="font-heading text-2xl font-semibold">Companies with us</h2>
          {companies.length === 0 ? <p className="mt-5 rounded-2xl border border-border bg-card p-8 text-center text-text-secondary">Our first support partners will appear here soon.</p> : (
            <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {companies.map((c, i) => (
                <li key={c.name} data-testid="company" className="flex flex-col rounded-2xl border border-border bg-card p-5">
                  <div className="flex items-start gap-3">
                    <span aria-hidden="true" className={`grid size-12 shrink-0 place-items-center rounded-xl text-lg font-bold ${TINTS[i % TINTS.length]}`}>{initials(c.name)}</span>
                    <div className="min-w-0">
                      <h3 className="text-lg leading-snug font-bold break-words">{c.name}</h3>
                      {c.type && <p className="text-text-secondary">{c.type}</p>}
                      <p className="mt-1 flex items-start gap-1 text-sm text-text-secondary"><MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> <span className="min-w-0 break-words">{c.area}</span></p>
                    </div>
                  </div>
                  {c.website && <a href={c.website} target="_blank" rel="noopener noreferrer nofollow" aria-label={`Website of ${c.name}`} className="mt-4 inline-flex min-h-11 items-center gap-1.5 self-start rounded-lg border border-border px-4 text-sm font-semibold text-[#1f4fd8] hover:border-[#1f4fd8]"><ExternalLink className="size-4" aria-hidden="true" /> Website</a>}
                </li>
              ))}
            </ul>
          )}

          <h2 className="mt-12 font-heading text-2xl font-semibold">Two ways to support our members</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {PROGRAMS.map(({ Icon, title, text }) => (
              <div key={title} className="rounded-2xl border border-border bg-card p-6">
                <span className="flex size-11 items-center justify-center rounded-xl bg-[#e6eeff] text-[#1f4fd8]"><Icon className="size-6" aria-hidden="true" /></span>
                <h3 className="mt-4 text-lg font-bold">{title}</h3>
                <p className="mt-1.5 text-text-secondary">{text}</p>
              </div>
            ))}
          </div>

          <h2 className="mt-12 font-heading text-2xl font-semibold">How it works</h2>
          <ol className="mt-5 grid gap-4 sm:grid-cols-3">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="rounded-2xl border border-border bg-card p-6">
                <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full bg-[#04042b] font-bold text-[#f2c14e]">{i + 1}</span>
                <h3 className="mt-3 font-bold">{title}</h3>
                <p className="mt-1 text-text-secondary">{text}</p>
              </li>
            ))}
          </ol>

          <div id="apply" className="mt-12 grid scroll-mt-6 grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div>
              <h2 className="font-heading text-2xl font-semibold">Tell us about your company</h2>
              <div className="mt-5"><PartnerForm /></div>
            </div>
            <aside className="rounded-2xl border border-[#f2c14e] bg-[#fff8e1] p-6 text-[#4a3500]">
              <h2 className="text-lg font-bold">Good to know</h2>
              <ul className="mt-3 flex list-disc flex-col gap-2.5 pl-5">{RULES.map((r) => <li key={r}>{r}</li>)}</ul>
              <p className="mt-5 flex items-start gap-2"><PhoneCall className="mt-0.5 size-5 shrink-0" aria-hidden="true" /><span>Questions first? <Link href="/contact" className="font-semibold underline">Contact us</Link></span></p>
            </aside>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
