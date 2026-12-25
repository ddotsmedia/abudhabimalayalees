import Link from 'next/link';
import { HandHeart, Flame, Users, Heart, LifeBuoy, Briefcase, Stethoscope, CalendarDays, Store, Plane, Check } from 'lucide-react';
import { getAbout } from '@/components/v2/about-data';
import { ABOUT } from '@/content/about';
import { JsonLd } from '@/components/seo/json-ld';
import { buildFaqSchema } from '@/lib/schema';
import { v2FontVars } from '@/components/v2/fonts';

const VALUES = [
  { t: 'Support', s: 'No Malayalee in Abu Dhabi should face a problem alone.', Icon: HandHeart, cls: 'bg-[#e6f0ff] text-v2-brand' },
  { t: 'Culture', s: 'Keeping Kerala’s festivals, food and language alive here.', Icon: Flame, cls: 'bg-v2-gold-tint text-[#8a5a00]' },
  { t: 'Connection', s: 'Neighbours, professionals and families who look out for each other.', Icon: Users, cls: 'bg-v2-green-tint text-v2-green' },
  { t: 'Care', s: 'Health camps, blood drives and help in hard times.', Icon: Heart, cls: 'bg-[#ffece6] text-[#b4421c]' },
];
const PROGRAMS = [
  { t: 'Community help desk', s: 'Guidance on visas, Emirates ID, schools and housing from members who have done it.', Icon: LifeBuoy, cls: 'bg-[#e6f0ff] text-v2-brand', cta: 'Get help', href: '/contact' },
  { t: 'Jobs network', s: 'Daily job openings shared across community WhatsApp groups and the jobs board.', Icon: Briefcase, cls: 'bg-v2-green-tint text-v2-green', cta: 'Browse jobs', href: '/jobs' },
  { t: 'Health camps', s: 'Free check-ups and blood donation drives with partner clinics.', Icon: Stethoscope, cls: 'bg-[#ffece6] text-[#b4421c]', cta: 'See health events', href: '/events' },
  { t: 'Festivals & culture', s: 'Onam, Vishu and Christmas celebrations, arts and sports for all ages.', Icon: CalendarDays, cls: 'bg-v2-gold-tint text-[#8a5a00]', cta: 'Upcoming events', href: '/events' },
  { t: 'Business network', s: 'A trusted directory and meetups for Malayalee-run businesses.', Icon: Store, cls: 'bg-[#f1ebff] text-[#6d3fd6]', cta: 'Business directory', href: '/business-directory' },
  { t: 'Newcomer support', s: 'A starter guide and a buddy for people who have just arrived in Abu Dhabi.', Icon: Plane, cls: 'bg-[#e3f6f8] text-[#0b6e7a]', cta: 'Join the community', href: '/register' },
];

export async function V2About() {
  const d = await getAbout();
  const stats = [
    { n: d.members, l: 'Community members', c: 'text-v2-brand' },
    { n: ABOUT.whatsappGroups ?? 0, l: 'WhatsApp groups', c: 'text-v2-green' },
    { n: d.events, l: 'Events organized', c: 'text-[#8a5a00]' },
    { n: d.businesses, l: 'Listed businesses', c: 'text-[#6d3fd6]' },
  ].filter((s) => s.n > 0);
  const story = ABOUT.story.filter(Boolean) as string[];
  const eyebrow = 'text-[13px] font-bold uppercase tracking-widest';
  const btn = 'inline-flex min-h-11 items-center justify-center rounded-xl px-6 py-3.5 font-bold';
  const tiers = [
    { tag: '', name: 'Community member', price: '', perks: ['Area WhatsApp group', 'Jobs & event updates', 'Help desk access'], box: 'bg-white border-v2-line', tagCls: 'bg-v2-green-tint text-v2-green', tick: 'text-v2-green', cta: 'Join free', href: '/register', ctaCls: 'bg-v2-green text-white' },
    { tag: 'Membership', name: 'ADM Group Membership', price: ABOUT.tiers.adm.price, perks: ABOUT.tiers.adm.perks, box: 'bg-v2-navy text-white border-v2-navy', tagCls: 'bg-v2-gold text-v2-navy', tick: 'text-v2-gold', cta: 'Become a member', href: '/adm-group-registration', ctaCls: 'bg-v2-gold text-v2-navy' },
    { tag: 'Card', name: 'LLH Privilege Card', price: ABOUT.tiers.llh.price, perks: ABOUT.tiers.llh.perks, box: 'bg-[#fff8e8] border-[#f2d08a]', tagCls: 'bg-v2-gold-tint text-[#6b4600]', tick: 'text-[#8a5a00]', cta: 'Get the card', href: '/adm-llh-privilege-card', ctaCls: 'bg-v2-ink text-white' },
  ];

  return (
    <main id="main-content" className={`${v2FontVars} flex-1 bg-v2-ground text-v2-ink`}>
      <JsonLd build={() => buildFaqSchema(ABOUT.faqs.map((f) => ({ question: f.q, answerText: f.a })))} />
      <section className="relative overflow-hidden bg-v2-navy text-white">
        <div aria-hidden="true" className="absolute -right-40 -top-44 size-[560px] rounded-full border-[60px] border-[#16285a]" />
        <div aria-hidden="true" className="absolute -bottom-24 right-56 hidden size-56 rounded-full bg-v2-gold opacity-90 md:block" />
        <div aria-hidden="true" className="absolute bottom-14 right-24 hidden size-28 rounded-full bg-v2-green md:block" />
        <div className="v2-wrap relative flex flex-col gap-5 py-16 md:py-24">
          <span className="v2-ml text-[22px] font-bold text-v2-gold">അബുദാബി മലയാളികൾ</span>
          <h1 className="v2-head max-w-[760px] text-4xl font-extrabold leading-[1.08] md:text-[56px]">A home away from home for every Malayalee in Abu Dhabi</h1>
          <p className="max-w-[640px] text-lg leading-relaxed text-[#c7d0e6]">A community-run organization helping Malayalees settle, find work, stay healthy and celebrate together.</p>
          <div className="flex flex-wrap gap-3">
            <Link href="#join" className={`${btn} bg-v2-gold text-v2-navy`}>Join the community</Link>
            <Link href="#programs" className={`${btn} border border-[#33456f] font-semibold text-white`}>What we do</Link>
          </div>
        </div>
      </section>

      {stats.length > 0 && (
        <section className="v2-wrap relative -mt-11">
          <dl className="v2-card grid overflow-hidden shadow-[0_10px_28px_rgba(15,23,42,.08)]" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
            {stats.map((s) => (
              <div key={s.l} className="flex flex-col gap-1 border-r border-[#eef1f6] p-6">
                <dd className={`v2-head order-1 text-[34px] font-extrabold ${s.c}`}>{s.n.toLocaleString('en-US')}</dd>
                <dt className="order-2 text-sm text-v2-muted">{s.l}</dt>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section className="v2-wrap flex flex-wrap items-center gap-12 pt-20">
        <div className="flex flex-1 basis-[460px] flex-col gap-4">
          <span className={`${eyebrow} text-v2-brand`}>Our story</span>
          <h2 className="v2-head text-3xl font-bold leading-tight md:text-4xl">Started by neighbours, grown by the community</h2>
          {story.map((p) => <p key={p} className="text-[17px] leading-[1.7] text-[#43506a]">{p}</p>)}
        </div>
        <div className="grid flex-1 basis-[400px] grid-cols-2 gap-3">
          {VALUES.map(({ t, s, Icon, cls }) => (
            <div key={t} className={`flex flex-col gap-2.5 rounded-[18px] p-5 ${cls}`}>
              <Icon className="size-6" aria-hidden="true" />
              <b className="text-[17px] text-v2-ink">{t}</b>
              <span className="text-sm leading-normal text-[#43506a]">{s}</span>
            </div>
          ))}
        </div>
      </section>

      <section id="programs" className="v2-wrap pt-20 scroll-mt-4">
        <span className={`${eyebrow} text-v2-green`}>What we do</span>
        <h2 className="v2-head mb-7 mt-2.5 text-3xl font-bold md:text-4xl">Programmes for every stage of life in Abu Dhabi</h2>
        <div className="grid gap-[18px]" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
          {PROGRAMS.map(({ t, s, Icon, cls, cta, href }) => (
            <article key={t} className="v2-card flex flex-col gap-3 p-6">
              <span className={`grid size-[52px] place-items-center rounded-2xl ${cls}`}><Icon className="size-6" aria-hidden="true" /></span>
              <h3 className="v2-head text-[19px] font-bold">{t}</h3>
              <p className="text-[15px] leading-relaxed text-v2-muted">{s}</p>
              <Link href={href} className="mt-auto inline-flex min-h-11 items-center text-sm font-semibold text-v2-brand">{cta} →</Link>
            </article>
          ))}
        </div>
      </section>

      <section id="join" className="mt-20 scroll-mt-4 border-y border-v2-line bg-white">
        <div className="v2-wrap py-16">
          <div className="mb-9 flex flex-col items-center gap-2.5 text-center">
            <span className={`${eyebrow} text-[#8a5a00]`}>Membership</span>
            <h2 className="v2-head text-3xl font-bold md:text-4xl">Choose how you belong</h2>
            <p className="max-w-[620px] text-[17px] text-v2-muted">Every Malayalee in Abu Dhabi is welcome. Pick the level that fits you.</p>
          </div>
          <div className="grid items-stretch gap-5" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
            {tiers.map((t) => (
              <article key={t.name} className={`flex flex-col gap-4 rounded-[20px] border-2 p-7 ${t.box}`}>
                {t.tag ? <span className={`self-start rounded-full px-2.5 py-1 text-xs font-bold ${t.tagCls}`}>{t.tag}</span> : <span aria-hidden="true" className="invisible self-start py-1 text-xs">&nbsp;</span>}
                <h3 className="v2-head text-2xl font-bold">{t.name}</h3>
                {t.price && <span className="v2-head text-3xl font-extrabold">{t.price}</span>}
                <ul className="flex flex-col gap-2.5 text-[15px]">
                  {t.perks.map((k) => <li key={k} className="flex gap-2.5"><Check className={`mt-0.5 size-4 shrink-0 ${t.tick}`} aria-hidden="true" />{k}</li>)}
                </ul>
                <Link href={t.href} className={`${btn} mt-auto text-center ${t.ctaCls}`}>{t.cta}</Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {d.gallery.length > 0 && (
        <section className="v2-wrap pt-20">
          <span className={`${eyebrow} text-[#b4421c]`}>Moments</span>
          <h2 className="v2-head mb-6 mt-2.5 text-3xl font-bold md:text-4xl">From our events</h2>
          <div className="grid grid-cols-2 gap-2.5 overflow-hidden rounded-[20px] md:grid-cols-4">
            {d.gallery.map((g) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={g.id} src={g.url} alt={g.title} loading="lazy" className="h-44 w-full object-cover" />
            ))}
            <Link href="/gallery" className="grid h-44 place-items-center bg-v2-navy font-bold text-white">View gallery →</Link>
          </div>
        </section>
      )}

      <section className="v2-wrap flex flex-wrap items-start gap-8 py-20">
        <div className="flex flex-1 basis-[460px] flex-col gap-2.5">
          <span className={`${eyebrow} text-v2-brand`}>Questions</span>
          <h2 className="v2-head mb-3 text-[32px] font-bold">Frequently asked</h2>
          {ABOUT.faqs.map((f) => (
            <details key={f.q} className="v2-card group overflow-hidden">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-base font-semibold [&::-webkit-details-marker]:hidden">
                {f.q}<span aria-hidden="true" className="text-xl text-v2-brand group-open:hidden">+</span><span aria-hidden="true" className="hidden text-xl text-v2-brand group-open:inline">−</span>
              </summary>
              <p className="px-5 pb-[18px] leading-relaxed text-[#43506a]">{f.a}</p>
            </details>
          ))}
        </div>
        <div className="flex flex-1 basis-[340px] flex-col gap-3.5 rounded-[20px] bg-v2-green p-8 text-white">
          <h2 className="v2-head text-[26px] font-bold">Talk to us</h2>
          <p className="leading-relaxed text-white">Need help settling in, a contact, or want to volunteer? Reach out and we’ll reply.</p>
          {d.wa ? <a href={d.wa} target="_blank" rel="noopener noreferrer" className={`${btn} bg-white text-center text-v2-green`}>Join our WhatsApp group</a> : <Link href="/contact" className={`${btn} bg-white text-center text-v2-green`}>Contact us</Link>}
          {(d.email || ABOUT.officeAddress) && (
            <div className="flex flex-col gap-1.5 border-t border-[#2e9a70] pt-2.5 text-sm text-white">
              {d.email && <a href={`mailto:${d.email}`} className="text-white underline">{d.email}</a>}
              {ABOUT.officeAddress && <span>{ABOUT.officeAddress}</span>}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
