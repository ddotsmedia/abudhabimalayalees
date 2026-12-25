import { pageMetadata } from '@/lib/page-metadata';
import Image from 'next/image';
import { Check } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { v2FontVars } from '@/components/v2/fonts';
import { SiteFooter } from '@/components/site-footer';
import { LlhRegistrationForm } from '@/components/llh/llh-registration-form';
import { LlhFaq } from '@/components/llh/llh-faq';
import { LLH_FAQ } from '@/content/llh-faq';
import { JsonLd } from '@/components/seo/json-ld';
import { buildFaqSchema } from '@/lib/schema';

export const metadata = pageMetadata({
  title: 'LLH Privilege Card 2027',
  description: 'LLH പ്രിവിലേജ് കാർഡിന് അപേക്ഷിക്കാം. Free healthcare discount card for Abudhabi Malayalees members. One card covers the whole family.',
  path: '/adm-llh-privilege-card',
});

const FACTS = ['ഗ്രൂപ്പ് അംഗങ്ങൾക്ക് സൗജന്യം', 'ഒരു കുടുംബത്തിന് ഒരു കാർഡ്', 'ആശുപത്രിയുടെ നയപ്രകാരം ഇളവുകൾ'] as const;

// 2027 redesign: navy, gold and LLH blue are taken from the card emblem and are specific to this page.
export default function LlhRegistrationPage() {
  return (
    <>
      <SiteHeader />
      <main lang="ml" className={`${v2FontVars} flex flex-1 flex-col bg-background`}>
        {/* Modern UI Redesign v2 (contact-number prompt) — a slim,
            page-local bar rather than a SiteHeader change, since that
            component is shared site-wide and this contact number is
            specific to LLH registration. `wa.me/<digits>` matches every
            other WhatsApp deep-link in this app (business-directory
            contact-card.tsx, classifieds listing-qr-code.tsx, etc.). */}
        <div className="border-b border-border bg-card px-4 py-2.5 sm:px-6">
          <div className="mx-auto flex w-full max-w-5xl justify-center sm:justify-end">
            <a
              href={`https://wa.me/971509379212?text=${encodeURIComponent('Hi, I have a question about the LLH Privilege Card.')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-center gap-1.5 text-sm font-medium text-[#0b4da2] hover:underline dark:text-[#7fb0f5]"
            >
              അന്വേഷണങ്ങൾക്ക്: 📞 +971 50 937 9212
            </a>
          </div>
        </div>

        <section className="bg-[#04042b] text-white">
          <div className="mx-auto grid w-full max-w-[1080px] items-center gap-6 px-5 pt-7 pb-24 text-center md:grid-cols-[minmax(0,1fr)_300px] md:gap-12 md:px-6 md:pt-12 md:pb-32 md:text-left">
            <Image
              src="/llh-emblem-2027.jpg"
              alt="Abudhabi Malayalees and LLH Hospital Privilege Card 2027"
              width={300}
              height={300}
              priority
              className="mx-auto size-52 rounded-full md:order-last md:size-[300px]"
            />
            <div>
              <h1 className="font-heading text-[2.125rem] leading-tight font-semibold text-balance md:text-[2.875rem]">
                LLH പ്രിവിലേജ് കാർഡ് 2027
              </h1>
              <p className="mx-auto mt-4 max-w-[46ch] text-[#c9d0ec] md:mx-0 md:text-lg">
                അബുദാബി മലയാളികൾക്കുള്ള ആരോഗ്യ ആനുകൂല്യങ്ങൾ. മെമ്പർഷിപ്പ് നമ്പർ ഉപയോഗിച്ച് അപേക്ഷിക്കുക. കുടുംബത്തിന് മുഴുവൻ ഒരു കാർഡ് മതി.
              </p>
              <ul className="mt-6 flex flex-wrap justify-center gap-x-7 gap-y-2.5 text-[15px] md:justify-start">
                {FACTS.map((fact) => (
                  <li key={fact} className="flex items-center gap-2">
                    <Check className="size-[18px] text-[#f2c14e]" strokeWidth={3} aria-hidden="true" />
                    {fact}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="register" className="scroll-mt-6 bg-[#f5f7fc] px-4 pb-14 md:px-6 dark:bg-background">
          <div className="mx-auto -mt-16 w-full max-w-[1080px] md:-mt-[72px]">
            <LlhRegistrationForm />
          </div>
        </section>

        <section className="bg-background px-4 py-14 sm:px-6">
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
            <div className="text-center">
              <h2 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">പതിവ് ചോദ്യങ്ങൾ</h2>
            </div>
            <JsonLd build={() => buildFaqSchema(LLH_FAQ.map((f) => ({ question: f.question, answerText: f.answer })))} />
            <LlhFaq />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
