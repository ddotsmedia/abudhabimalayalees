import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight, Banknote, BriefcaseMedical, ExternalLink, Gem, Luggage, Phone, PlaneTakeoff, type LucideIcon } from 'lucide-react';
import { pageMetadata } from '@/lib/page-metadata';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { TravelChecklist } from '@/components/community/travel-checklist';

export const metadata = pageMetadata({
  title: 'Travel Between Abu Dhabi and Kerala',
  description: 'Gold and cash limits, medicines, a packing checklist and the official websites of the four Kerala airports, for Malayalees in Abu Dhabi.',
  path: '/travel',
});

// Facts come only from the official pages linked below, read on this date.
const CHECKED = '25 December 2026';
const AIRPORTS = [
  { code: 'COK', name: 'Kochi', full: 'Cochin International Airport', href: 'https://www.cial.aero/', phone: '+91 484 2610115' },
  { code: 'CCJ', name: 'Kozhikode', full: 'Calicut International Airport', href: 'https://www.aai.aero/en/airports/calicut', phone: '+91 483 2719401' },
  { code: 'CNN', name: 'Kannur', full: 'Kannur International Airport' },
  { code: 'TRV', name: 'Thiruvananthapuram', full: 'Thiruvananthapuram International Airport' },
];
const LINK = 'inline-flex min-h-11 items-center gap-1.5 font-semibold text-[#1f4fd8] underline underline-offset-4';

function Out({ href, children }: { href: string; children: ReactNode }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className={LINK}>{children} <ExternalLink className="size-4 shrink-0" aria-hidden="true" /></a>;
}
function Rule({ Icon, tint, title, children }: { Icon: LucideIcon; tint: string; title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-5 sm:p-6">
      <span className={`grid size-12 place-items-center rounded-2xl ${tint}`}><Icon className="size-6" aria-hidden="true" /></span>
      <h3 className="font-heading text-xl font-semibold">{title}</h3>
      {children}
    </section>
  );
}
const Big = ({ value, label }: { value: string; label: string }) => <div className="rounded-xl bg-muted p-3"><dd className="text-2xl font-bold">{value}</dd><dt className="text-sm text-text-secondary">{label}</dt></div>;

export default function TravelPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background text-foreground">
        <section className="relative overflow-hidden bg-[#04042b] text-white">
          <svg aria-hidden="true" viewBox="210 40 390 230" className="absolute inset-y-6 right-4 hidden h-[calc(100%-3rem)] w-2/5 opacity-70 lg:block">
            <path d="M230 250C330 70 460 60 580 150" fill="none" stroke="#f2c14e" strokeWidth="2.5" strokeDasharray="8 9" />
            <circle cx="230" cy="250" r="6" fill="#f2c14e" /><circle cx="580" cy="150" r="6" fill="#f2c14e" />
          </svg>
          <div className="relative mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
            <p lang="ml" className="font-semibold text-[#f2c14e]">നാട്ടിലേക്ക് പോകുമ്പോൾ</p>
            <h1 className="mt-3 max-w-xl font-heading text-3xl leading-tight font-bold sm:text-5xl">Travel between Abu Dhabi and Kerala</h1>
            <p className="mt-4 max-w-xl text-lg text-[#d5daf0]">What you can carry, what you must declare, and what to pack.</p>
          </div>
        </section>
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-12 px-4 py-8 sm:px-6 sm:py-12">
          <p className="rounded-xl border border-[#f2c14e] bg-[#fff8e1] p-4 text-[#4a3500]">Last checked: {CHECKED}. Rules change. Open the official link before you buy gold or pack medicine.</p>

          <section aria-labelledby="rules-title">
            <h2 id="rules-title" className="font-heading text-2xl font-semibold">What you can carry</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <Rule Icon={Gem} tint="bg-[#fff3d1] text-[#7a5200]" title="Gold jewellery to India">
                <p>Free of duty if you lived outside India for more than one year:</p>
                <dl className="grid grid-cols-2 gap-2"><Big value="40 g" label="for a woman" /><Big value="20 g" label="for other passengers" /></dl>
                <p className="text-text-secondary">Coins and bars do not count as jewellery. If you carry more, declare it in the red channel.</p>
                <Out href="https://pib.gov.in/PressReleasePage.aspx?PRID=2222384">Ministry of Finance, India</Out>
              </Rule>
              <Rule Icon={Luggage} tint="bg-[#e6eeff] text-[#1f4fd8]" title="Other goods to India">
                <dl className="grid grid-cols-2 gap-2"><Big value="Rs 75,000" label="free of duty, for residents and visitors of Indian origin" /><Big value="1 laptop" label="for each person over 18" /></dl>
                <p className="text-text-secondary">The weight of your bags depends on your ticket. Look at the ticket or ask the airline.</p>
                <Out href="https://pib.gov.in/PressReleasePage.aspx?PRID=2222384">Ministry of Finance, India</Out>
              </Rule>
              <Rule Icon={Banknote} tint="bg-[#e3f4ea] text-[#0b6b3a]" title="Cash and valuables, UAE side">
                <dl><Big value="AED 60,000" label="Above this, declare cash, gold and other valuables when you leave or enter the UAE" /></dl>
                <p className="text-text-secondary">Use the Afseh app or website. Declaring is free.</p>
                <Out href="https://icp.gov.ae/en/media-center/identity-citizenship-customs-and-ports-security-instructs-travellers-to-disclose-cash-amounts">ICP, UAE</Out>
                <Out href="https://declare.customs.ae">Declare on Afseh</Out>
              </Rule>
              <Rule Icon={BriefcaseMedical} tint="bg-[#fdeae2] text-[#a33a12]" title="Medicines to the UAE">
                <dl><Big value="3 months" label="is the most you should bring, only for yourself" /></dl>
                <p className="text-text-secondary">Carry the prescription and keep the original box. Some medicines sold in India are controlled or not allowed in the UAE. Check the list first.</p>
                <Out href="https://www.ede.gov.ae/en/w/issue-of-permit-to-import-medicines-for-personal-use">Emirates Drug Establishment</Out>
              </Rule>
            </div>
          </section>

          <TravelChecklist />

          <section aria-labelledby="airports-title">
            <h2 id="airports-title" className="font-heading text-2xl font-semibold">Airports in Kerala</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {AIRPORTS.map((a) => (
                <li key={a.code} className="flex items-start gap-4 rounded-2xl border border-border bg-card p-4">
                  <span className="grid h-14 w-16 shrink-0 place-items-center rounded-xl bg-[#04042b] text-lg font-bold text-[#f2c14e]">{a.code}</span>
                  <div className="min-w-0">
                    <h3 className="font-bold">{a.name}</h3>
                    <p className="text-sm text-text-secondary">{a.full}</p>
                    <div className="flex flex-wrap gap-x-4">
                      {a.href && <Out href={a.href}>Website</Out>}
                      {a.phone && <a href={`tel:${a.phone.replace(/\s/g, '')}`} className={LINK}><Phone className="size-4" aria-hidden="true" /> {a.phone}</a>}
                      <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(a.full)}`} target="_blank" rel="noopener noreferrer" className={LINK}>Map</a>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="trouble-title" className="rounded-3xl bg-[#0b6b3a] p-6 text-white sm:p-8">
            <PlaneTakeoff className="size-8 text-[#f2c14e]" aria-hidden="true" />
            <h2 id="trouble-title" className="mt-3 font-heading text-2xl font-bold">Lost your passport, or need help?</h2>
            <p className="mt-2 max-w-xl">Call the free Indian government help line, day or night. In an emergency, the Embassy can help with an Emergency Certificate.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href="tel:80046342" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-white px-5 font-semibold text-[#0b6b3a]"><Phone className="size-5" aria-hidden="true" /> 800 46342</a>
              <Link href="/norka" className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-white/60 px-5 font-semibold">NORKA help <ArrowRight className="size-5" aria-hidden="true" /></Link>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
