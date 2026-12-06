import Link from 'next/link';
import { Search, MapPin } from 'lucide-react';
import { getDoctors, parseDoctorParams, SPECIALTIES, type DoctorParams } from '@/components/v2/doctors-data';
import { BusinessCard, initial } from '@/components/v2/v2-business-card';
import { v2FontVars } from '@/components/v2/fonts';

const href = (p: DoctorParams, patch: Partial<DoctorParams>) => {
  const m = { ...p, ...patch };
  const q = new URLSearchParams();
  if (m.search) q.set('search', m.search);
  if (m.area) q.set('area', m.area);
  if (m.specialty) q.set('specialty', m.specialty);
  const s = q.toString();
  return `/healthcare${s ? `?${s}` : ''}`;
};

export async function V2Doctors({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const p = parseDoctorParams(searchParams);
  const d = await getDoctors(p);
  const filtered = !!(p.search || p.area || p.specialty);
  const total = d.clinicTotal + d.docTotal;
  const btn = 'inline-flex min-h-11 items-center justify-center rounded-[10px] px-4 text-sm font-semibold';
  const now = Date.now();

  return (
    <main id="main-content" className={`${v2FontVars} flex-1 bg-v2-ground text-v2-ink`}>
      <section className="border-b border-v2-line bg-[#EEF3FF]">
        <div className="v2-wrap py-10">
          <nav aria-label="Breadcrumb" className="text-sm text-v2-muted"><Link href="/" className="text-v2-brand">Home</Link> / Doctors</nav>
          <h1 className="v2-head mt-2 text-[30px] font-extrabold md:text-4xl">Malayali doctors &amp; clinics in Abu Dhabi</h1>
          <form action="/healthcare" method="get" className="mt-6 flex max-w-[760px] flex-wrap gap-2 rounded-2xl bg-white p-2">
            {p.specialty && <input type="hidden" name="specialty" value={p.specialty} />}
            <label className="flex min-h-11 flex-1 basis-[220px] items-center gap-2 px-3 text-v2-muted">
              <Search className="size-5" aria-hidden="true" /><span className="sr-only">Search doctors and clinics</span>
              <input name="search" type="search" defaultValue={p.search ?? ''} placeholder="Name, specialty or clinic…" className="w-full bg-transparent text-[15px] text-v2-ink outline-none placeholder:text-v2-muted" />
            </label>
            {d.areas.length > 0 && (
              <label className="flex min-h-11 items-center gap-2 px-2 text-v2-muted">
                <MapPin className="size-5" aria-hidden="true" /><span className="sr-only">Area</span>
                <select name="area" defaultValue={p.area ?? ''} className="min-h-11 bg-transparent text-sm text-v2-ink">
                  <option value="">All Abu Dhabi</option>
                  {d.areas.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </label>
            )}
            <button type="submit" className="min-h-11 rounded-[10px] bg-v2-brand px-6 text-sm font-semibold text-white hover:bg-v2-brand-hover">Search</button>
          </form>
          <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Specialty">
            {SPECIALTIES.map((s) => {
              const on = p.specialty === s.key;
              return <Link key={s.key} href={href(p, { specialty: on ? undefined : s.key })} aria-pressed={on} className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium ${on ? 'border-v2-brand bg-v2-brand text-white' : 'border-v2-line bg-white text-v2-ink hover:border-v2-brand'}`}>{s.label}</Link>;
            })}
          </div>
        </div>
      </section>

      <section className="v2-wrap py-8">
        {total === 0 ? (
          <div className="v2-card flex flex-col items-center gap-3 p-10 text-center">
            <h2 className="v2-head text-xl font-bold">{filtered ? 'No doctors match your search' : 'No doctors listed yet'}</h2>
            <p className="max-w-md text-v2-muted">{filtered ? 'Try another specialty or area, or clear the filters.' : 'Be among the first Malayali doctors and clinics listed here.'}</p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              {filtered && <Link href="/healthcare" className={`${btn} border border-v2-line bg-white`}>Clear filters</Link>}
              <Link href="/business-register" className={`${btn} bg-v2-brand text-white hover:bg-v2-brand-hover`}>Add your clinic</Link>
              <Link href="/register" className={`${btn} border border-v2-line bg-white`}>Are you a doctor? Create your profile</Link>
            </div>
          </div>
        ) : (
          <>
            <p className="text-sm text-v2-muted">{total} listing{total === 1 ? '' : 's'}</p>
            {d.clinics.length > 0 && (
              <>
                <h2 className="v2-head mt-4 text-xl font-bold">Clinics &amp; hospitals</h2>
                <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{d.clinics.map((r) => <BusinessCard key={r.id} r={r} now={now} />)}</div>
              </>
            )}
            {d.docs.length > 0 && (
              <>
                <h2 className="v2-head mt-8 text-xl font-bold">Doctors</h2>
                <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {d.docs.map((m) => (
                    <article key={m.id} className="v2-card flex flex-col gap-3 p-4">
                      <div className="flex items-center gap-3">
                        <span className="v2-head grid size-12 shrink-0 place-items-center rounded-full bg-[#E6F0FF] text-lg font-bold text-v2-brand">{initial(m.name)}</span>
                        <div className="min-w-0"><h3 className="v2-head truncate font-bold">{m.name}</h3><span className="text-[13px] text-v2-muted">{[m.occupation, m.company, m.area?.replace(/_/g, ' ')].filter(Boolean).join(' · ')}</span></div>
                      </div>
                      <Link href={`/directory/${m.id}`} className={`${btn} self-start bg-v2-brand text-white hover:bg-v2-brand-hover`}>View profile</Link>
                    </article>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </section>
    </main>
  );
}
