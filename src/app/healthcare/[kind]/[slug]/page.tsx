import { cache, type ReactNode } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { FACILITY_KINDS, getDoctorsBySlug, getFacility } from '@/components/v2/healthcare-data';
import { telLink, waLink } from '@/components/v2/v2-business-card';
import { v2FontVars } from '@/components/v2/fonts';

type Props = { params: Promise<{ kind: string; slug: string }> };

const LEVEL: Record<string, string> = { gp: 'General practitioner', specialist: 'Specialist', consultant: 'Consultant' };
const KIND: Record<string, string> = { hospital: 'Hospital', clinic: 'Clinic', pharmacy: 'Pharmacy', lab: 'Lab' };
const dr = (n: string) => (/^dr\.?\s/i.test(n) ? n : `Dr. ${n}`);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// /healthcare/doctors/<slug> is a doctor; /healthcare/hospital|clinic|pharmacy|lab/<slug> is a place.
const find = cache(async (kind: string, slug: string) => {
  if (kind === 'doctors') {
    const [doctor] = await getDoctorsBySlug([slug]);
    return doctor ? { doctor, place: null } : null;
  }
  if (!(FACILITY_KINDS as readonly string[]).includes(kind)) return null;
  const place = await getFacility(kind, slug);
  return place ? { doctor: null, place } : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { kind, slug } = await params;
  const hit = await find(kind, slug);
  if (!hit) return { title: 'Not found | Abudhabi Malayalees', robots: { index: false } };
  const name = hit.doctor ? dr(hit.doctor.name) : hit.place.name;
  const what = hit.doctor ? [hit.doctor.specialty?.name, LEVEL[hit.doctor.title]].filter(Boolean).join(', ') : KIND[hit.place.type];
  return {
    title: `${name} | Abudhabi Malayalees`,
    description: `${name}, ${what} in Abu Dhabi: contact details, languages and insurance.`,
    alternates: { canonical: `https://abudhabimalayalees.com/healthcare/${kind}/${slug}` },
  };
}

function Contact({ place }: { place: { name: string; area: string | null; address: string | null; phone: string | null; whatsapp: string | null; latitude: number | null; longitude: number | null } }) {
  const tel = telLink(place.phone);
  const wa = waLink(place.whatsapp);
  const button = 'inline-flex min-h-11 items-center rounded-[10px] px-4 text-sm font-semibold';
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <b className="block text-v2-ink">{place.name}</b>
        <span className="text-sm text-v2-muted">{[place.address, place.area].filter(Boolean).join(', ') || 'Abu Dhabi'}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {tel && <a href={tel} className={`${button} bg-v2-teal text-white`}>Call</a>}
        {wa && <a href={wa} className={`${button} bg-v2-green-tint text-v2-green`}>WhatsApp</a>}
        {place.latitude != null && place.longitude != null && (
          <a href={`https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`} target="_blank" rel="noopener noreferrer" className={`${button} border border-[#cbd3e3]`}>Directions</a>
        )}
        {!tel && !wa && <span className="text-sm text-v2-muted">No phone number listed yet.</span>}
      </div>
    </div>
  );
}

const Card = ({ id, title, children }: { id?: string; title: string; children: ReactNode }) => (
  <section id={id} className="v2-card flex scroll-mt-28 flex-col gap-4 p-5 sm:p-6">
    <h2 className="v2-head text-lg font-bold">{title}</h2>
    {children}
  </section>
);

export default async function HealthcareProfilePage({ params }: Props) {
  const { kind, slug } = await params;
  const hit = await find(kind, slug);
  if (!hit) notFound();
  const { doctor: d, place: f } = hit;
  const item = d ?? f;
  const name = d ? dr(d.name) : f.name;
  const insurers = [...new Set(d ? d.facilities.flatMap((x) => x.insurers) : f.insurers)];
  const facts: [string, string][] = (
    d
      ? [
          ['Qualifications', d.quals], ['Experience', d.yearsExp != null ? `${d.yearsExp} years` : null], ['Languages', d.languages.join(', ')], ['Also treats', d.sub.join(', ')],
          ['Consultation from', d.fee != null ? `AED ${d.fee}` : null], ['Video consultation', d.video ? 'Yes' : null], ['Home visit', d.home ? 'Yes' : null], ['Insurance', insurers.map(cap).join(', ')],
        ]
      : [['Emergency', f.er ? 'Open 24 hours' : null], ['Services', f.services.map(cap).join(', ')], ['Insurance', insurers.map(cap).join(', ')]]
  ).filter((x): x is [string, string] => !!x[1]);

  return (
    <>
      <SiteHeader />
      <main id="main-content" className={`${v2FontVars} flex-1 bg-[#F4F8FB] text-v2-ink`}>
        <div className="v2-wrap flex max-w-4xl flex-col gap-5 py-10">
          <nav aria-label="Breadcrumb" className="text-sm text-v2-muted"><Link href="/" className="text-v2-teal">Home</Link> / <Link href="/healthcare" className="text-v2-teal">Healthcare</Link> / {name}</nav>
          <header className="v2-card flex flex-wrap items-center gap-5 p-5 sm:p-6">
            {d?.photo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={d.photo} alt="" className="size-24 flex-none rounded-full object-cover" />
            )}
            <div className="min-w-0">
              <h1 className="v2-head break-words text-[28px] font-extrabold leading-tight">{name}</h1>
              <p className="mt-1 font-semibold text-v2-teal">{d ? [d.specialty?.name, LEVEL[d.title]].filter(Boolean).join(' · ') : [KIND[f.type], f.area].filter(Boolean).join(' · ')}</p>
              <div className="mt-2 flex flex-wrap gap-1.5 text-xs font-semibold">
                {item!.verified && <span className="rounded-md bg-v2-green-tint px-2 py-1 text-v2-green">✓ DOH licensed</span>}
                {item!.rating != null && <span className="rounded-md bg-v2-gold-tint px-2 py-1 text-[#6B4600]">★ {item!.rating.toFixed(1)} ({item!.ratingN})</span>}
              </div>
            </div>
          </header>

          {(facts.length > 0 || d?.about) && (
            <Card title="Details">
              {d?.about && <p className="whitespace-pre-line text-[15px] text-[#334155]">{d.about}</p>}
              <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                {facts.map(([k, v]) => <div key={k}><dt className="text-xs font-bold uppercase tracking-[.06em] text-v2-muted">{k}</dt><dd className="text-[15px]">{v}</dd></div>)}
              </dl>
            </Card>
          )}

          <Card id="book" title={d ? 'Book an appointment' : 'Contact'}>
            {d && <p className="text-sm text-v2-muted">Please book directly with the clinic. We do not collect any patient details.</p>}
            {d ? (d.facilities.length ? d.facilities.map((x) => <Contact key={x.id} place={x} />) : <p className="text-sm text-v2-muted">No clinic is listed for this doctor yet.</p>) : <Contact place={f} />}
          </Card>

          {f && (
            <Card id="doctors" title="Doctors here">
              {f.doctors.length ? (
                <ul className="grid gap-2 sm:grid-cols-2">
                  {f.doctors.map((x) => (
                    <li key={x.id}><Link href={`/healthcare/doctors/${x.slug}`} className="flex min-h-11 flex-col rounded-xl border border-v2-line p-3 hover:border-v2-teal"><b>{dr(x.name)}</b><span className="text-sm text-v2-muted">{x.specialty?.name ?? LEVEL[x.title]}</span></Link></li>
                  ))}
                </ul>
              ) : <p className="text-sm text-v2-muted">No doctors are listed here yet.</p>}
            </Card>
          )}
          <p className="text-sm text-v2-muted">Information here doesn&apos;t replace medical advice. In an emergency call 998.</p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
