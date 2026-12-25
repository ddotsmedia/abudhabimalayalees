import Link from 'next/link';
import { BadgeCheck, HeartHandshake, IdCard, PhoneCall } from 'lucide-react';
import { pageMetadata } from '@/lib/page-metadata';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { PartnerForm } from '@/components/partners/partner-form';

export const metadata = pageMetadata({
  title: 'Become a Discount Partner',
  description: 'Give a discount to Abudhabi Malayalees members and privilege card holders. Free for companies in Abu Dhabi.',
  path: '/partners',
});

const PROGRAMS = [
  { Icon: BadgeCheck, title: 'Member discount', text: 'For all Abudhabi Malayalees members. They show their digital membership card at your shop. The QR code on it opens our website, which shows only "Valid" or "Not valid".' },
  { Icon: IdCard, title: 'Privilege card discount', text: 'For families who hold the privilege card. You choose the discount and the conditions. Our team explains the details when we call you.' },
];
const STEPS = [
  ['Send the form', 'It takes about two minutes.'],
  ['We call you', 'Our team agrees the discount and the conditions with you.'],
  ['Your offer goes online', 'Members see it on our Member Offers page, with your phone number and website.'],
];
const RULES = [
  'Taking part is free. There is no fee for the company or for the member.',
  'You decide the discount, the conditions and the last day.',
  'You can change or stop your offer at any time. Just tell us.',
  'We never give our members\' details to companies.',
  'Your company is responsible for giving the discount that it promised.',
];

export default function PartnersPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <section className="bg-[#04042b] py-12 text-white sm:py-16">
          <div className="mx-auto w-full max-w-5xl px-4 sm:px-6">
            <p lang="ml" className="font-semibold text-[#f2c14e]">അംഗങ്ങൾക്ക് ഡിസ്കൗണ്ട് നൽകാൻ താല്പര്യമുള്ള സ്ഥാപനങ്ങൾക്ക്</p>
            <h1 className="mt-3 max-w-3xl font-heading text-3xl leading-tight font-bold sm:text-5xl">Give our members a discount, and be found by the community</h1>
            <p className="mt-4 max-w-2xl text-lg text-[#c9d0ec]">For shops, restaurants, clinics, schools and services in Abu Dhabi. Free to join.</p>
            <a href="#apply" className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#f2b33d] px-6 font-semibold text-[#1b1b3a] hover:bg-[#e5a52c]"><HeartHandshake className="size-5" aria-hidden="true" /> Become a partner</a>
          </div>
        </section>

        <div className="mx-auto w-full max-w-5xl px-4 py-10 text-foreground sm:px-6 sm:py-14">
          <h2 className="font-heading text-2xl font-semibold">Two ways to take part</h2>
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
          <p className="mt-10 text-text-secondary"><Link href="/offers" className="font-semibold text-[#1f4fd8] underline">See the offers our members have now</Link></p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
