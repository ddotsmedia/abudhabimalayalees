import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { getUiVersion } from '@/lib/ui-version';
import { getDoctorsBySlug } from '@/components/v2/healthcare-data';
import { v2FontVars } from '@/components/v2/fonts';

export const metadata: Metadata = { title: 'Compare doctors | Abu Dhabi Malayalees', robots: { index: false } };
const LEVEL: Record<string, string> = { gp: 'General practitioner', specialist: 'Specialist', consultant: 'Consultant' };
const dr = (n: string) => (/^dr\.?\s/i.test(n) ? n : `Dr. ${n}`);

export default async function ComparePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if ((await getUiVersion()) !== 'v2') redirect('/business-directory?category=healthcare');
  const raw = (await searchParams).d;
  const slugs = (Array.isArray(raw) ? raw.join(',') : raw ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  const docs = await getDoctorsBySlug(slugs);
  const rows: [string, (d: (typeof docs)[number]) => string][] = [
    ['Specialty', (d) => d.specialty?.name ?? '—'],
    ['Level', (d) => LEVEL[d.title]],
    ['Experience', (d) => (d.yearsExp != null ? `${d.yearsExp} years` : '—')],
    ['Languages', (d) => d.languages.join(', ') || '—'],
    ['Consultation from', (d) => (d.fee != null ? `AED ${d.fee}` : '—')],
    ['Rating', (d) => (d.rating != null ? `★ ${d.rating.toFixed(1)} (${d.ratingN})` : 'No reviews yet')],
    ['DOH licence', (d) => (d.verified ? '✓ Verified' : 'Not yet verified')],
    ['Video consultation', (d) => (d.video ? 'Yes' : 'No')],
    ['Home visit', (d) => (d.home ? 'Yes' : 'No')],
    ['Works at', (d) => d.facilities.map((f) => f.name).join(', ') || '—'],
    ['Insurance', (d) => [...new Set(d.facilities.flatMap((f) => f.insurers))].map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join(', ') || '—'],
    ['Next available', (d) => d.slots[0]?.label ?? 'No online schedule'],
  ];
  return (
    <>
      <SiteHeader />
      <main id="main-content" className={`${v2FontVars} flex-1 bg-[#F4F8FB] text-v2-ink`}>
        <div className="v2-wrap py-10">
          <nav aria-label="Breadcrumb" className="text-sm text-v2-muted"><Link href="/" className="text-v2-teal">Home</Link> / <Link href="/healthcare" className="text-v2-teal">Healthcare</Link> / Compare</nav>
          <h1 className="v2-head mt-2 text-[30px] font-extrabold">Compare doctors</h1>
          {docs.length < 2 ? (
            <div className="v2-card mt-6 flex flex-col items-center gap-3 p-10 text-center">
              <h2 className="v2-head text-xl font-bold">Pick at least two doctors to compare</h2>
              <p className="max-w-md text-v2-muted">Tick “Compare” on up to three doctors in the directory, then come back here.</p>
              <Link href="/healthcare" className="inline-flex min-h-11 items-center rounded-[10px] bg-v2-teal px-4 text-sm font-semibold text-white">Find doctors</Link>
            </div>
          ) : (
            <div className="v2-card mt-6 overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-v2-line"><th scope="col" className="p-4"><span className="sr-only">Detail</span></th>
                    {docs.map((d) => (
                      <th key={d.id} scope="col" className="p-4 align-top">
                        <Link href={`/healthcare/doctors/${d.slug}`} className="v2-head text-base font-bold text-v2-ink hover:text-v2-teal">{dr(d.name)}</Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(([label, fn]) => (
                    <tr key={label} className="border-b border-[#EEF2F5] last:border-0">
                      <th scope="row" className="p-4 text-xs font-bold uppercase tracking-[.06em] text-v2-muted">{label}</th>
                      {docs.map((d) => <td key={d.id} className="p-4">{fn(d)}</td>)}
                    </tr>
                  ))}
                  <tr>
                    <th scope="row" className="p-4"><span className="sr-only">Request</span></th>
                    {docs.map((d) => <td key={d.id} className="p-4"><Link href={`/healthcare/doctors/${d.slug}#book`} className="inline-flex min-h-11 items-center rounded-[10px] bg-v2-teal px-4 font-semibold text-white">Request appointment</Link></td>)}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-6 text-sm text-v2-muted">Information here doesn&apos;t replace medical advice. In an emergency call 998.</p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
