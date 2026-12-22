import Link from 'next/link';
import { Search, MapPin } from 'lucide-react';
import { getJobs, JOBS_PAGE, JOB_TYPES } from '@/components/v2/jobs-events-data';
import { v2FontVars } from '@/components/v2/fonts';

const TYPE_LABEL: Record<string, string> = { full_time: 'Full-time', part_time: 'Part-time', contract: 'Contract', internship: 'Internship', freelance: 'Freelance', other: 'Other' };
const PERIOD: Record<string, string> = { month: 'month', year: 'year', hour: 'hour', day: 'day', week: 'week' };

function ago(d: Date) {
  const days = Math.floor((Date.now() - d.getTime()) / 86400000);
  return days <= 0 ? 'Posted today' : days === 1 ? 'Posted 1 day ago' : `Posted ${days} days ago`;
}
function qs(p: Record<string, string | number | undefined>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(p)) if (v !== undefined && v !== '' && !(k === 'page' && Number(v) <= 1)) q.set(k, String(v));
  const s = q.toString();
  return `/jobs${s ? `?${s}` : ''}`;
}

export async function V2Jobs({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const d = await getJobs(searchParams);
  const p = d.params;
  const filtered = !!(p.search || p.area || p.industry || p.type);
  const pages = Math.max(1, Math.ceil(d.total / JOBS_PAGE));
  const btn = 'inline-flex min-h-11 items-center justify-center rounded-[10px] px-4 text-sm font-semibold';
  const typeN = new Map(d.typeCounts.map((t) => [t.type as string, t.n]));

  return (
    <main id="main-content" className={`${v2FontVars} flex-1 bg-v2-ground text-v2-ink`}>
      <section className="bg-v2-green text-white">
        <div className="v2-wrap py-12">
          <h1 className="v2-head max-w-2xl text-[30px] font-extrabold leading-tight md:text-4xl">Find work in Abu Dhabi, through people you trust</h1>
          <p className="mt-2 text-white">Jobs posted by community businesses and verified employers.</p>
          <form action="/jobs" method="get" className="mt-6 flex max-w-[760px] flex-wrap gap-2 rounded-2xl bg-white p-2 text-v2-ink">
            <label className="flex min-h-11 flex-1 basis-[200px] items-center gap-2 px-3 text-v2-muted">
              <Search className="size-5" aria-hidden="true" /><span className="sr-only">Job title or skill</span>
              <input name="search" type="search" defaultValue={p.search ?? ''} placeholder="Job title or skill" className="w-full bg-transparent text-[15px] text-v2-ink outline-none placeholder:text-v2-muted" />
            </label>
            {d.areas.length > 0 && (
              <label className="flex min-h-11 items-center gap-2 px-2 text-v2-muted"><MapPin className="size-5" aria-hidden="true" /><span className="sr-only">Area</span>
                <select name="area" defaultValue={p.area ?? ''} className="min-h-11 bg-transparent text-sm text-v2-ink"><option value="">All areas</option>{d.areas.map((a) => <option key={a} value={a}>{a}</option>)}</select>
              </label>
            )}
            {p.type && <input type="hidden" name="type" value={p.type} />}
            {p.industry && <input type="hidden" name="industry" value={p.industry} />}
            <button type="submit" className={`${btn} bg-v2-green text-white`}>Find jobs</button>
          </form>
          {d.sectors.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-3">
              {d.sectors.map((s) => (
                <Link key={s.name} href={qs({ ...p, industry: p.industry === s.name ? undefined : s.name, page: 1 })} className="inline-flex min-h-11 flex-col justify-center rounded-xl bg-white/10 px-4 py-2 text-white hover:bg-white/20">
                  <b className="text-sm">{s.name}</b><span className="text-xs text-white">{s.n} open {s.n === 1 ? 'role' : 'roles'}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="v2-wrap grid gap-6 py-8 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Job type">
            <Link href={qs({ ...p, type: undefined, page: 1 })} aria-current={!p.type ? "true" : undefined} className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold ${!p.type ? 'bg-v2-ink text-white' : 'border border-v2-line bg-white'}`}>All</Link>
            {JOB_TYPES.filter((t) => typeN.get(t)).map((t) => (
              <Link key={t} href={qs({ ...p, type: p.type === t ? undefined : t, page: 1 })} aria-current={p.type === t ? "true" : undefined} className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold ${p.type === t ? 'bg-v2-ink text-white' : 'border border-v2-line bg-white'}`}>{TYPE_LABEL[t]}</Link>
            ))}
          </div>

          {d.rows.length === 0 ? (
            <div className="v2-card flex flex-col items-center gap-3 p-10 text-center">
              <h2 className="v2-head text-xl font-bold">{filtered ? 'No jobs match your search' : 'No jobs posted yet'}</h2>
              <p className="max-w-md text-v2-muted">{filtered ? 'Try different keywords, or clear the filters.' : 'New roles from community businesses appear here.'}</p>
              {filtered ? <Link href="/jobs" className={`${btn} bg-v2-brand text-white`}>Clear filters</Link> : <Link href="/jobs/new" className={`${btn} bg-v2-brand text-white`}>Post a job</Link>}
            </div>
          ) : (
            d.rows.map((j) => (
              <article key={j.id} className="v2-card flex flex-wrap items-center gap-4 p-5">
                <span className="v2-head grid size-12 shrink-0 place-items-center rounded-xl bg-v2-green-tint text-lg font-bold text-v2-green">{j.company.trim().charAt(0).toUpperCase()}</span>
                <div className="min-w-0 flex-1 basis-[240px]">
                  <h3 className="v2-head text-lg font-bold">{j.title}</h3>
                  <span className="text-sm text-v2-muted">{j.company}</span>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-v2-green-tint px-2.5 py-1 font-semibold text-v2-green">{TYPE_LABEL[j.type] ?? j.type}</span>
                    <span className="rounded-full bg-v2-ground px-2.5 py-1 text-v2-muted">{j.area}</span>
                    {j.salaryVisible && (j.salaryMin || j.salaryMax) && (
                      <span className="rounded-full bg-v2-gold-tint px-2.5 py-1 text-[#8A5A00]">{j.salaryCurrency} {[j.salaryMin, j.salaryMax].filter(Boolean).map((n) => Number(n).toLocaleString('en-US')).join('–')}/{PERIOD[j.salaryPeriod] ?? 'month'}</span>
                    )}
                    <span className="rounded-full bg-v2-ground px-2.5 py-1 text-v2-muted">{ago(j.createdAt)}</span>
                  </div>
                </div>
                <Link href={`/jobs/${j.id}`} className={`${btn} bg-v2-brand text-white hover:bg-v2-brand-hover`}>Apply</Link>
              </article>
            ))
          )}

          {pages > 1 && (
            <nav aria-label="Pagination" className="mt-2 flex flex-wrap items-center justify-center gap-2">
              {p.page > 1 && <Link href={qs({ ...p, page: p.page - 1 })} className={`${btn} border border-v2-line bg-white`}>← Previous</Link>}
              <span className="px-3 text-sm text-v2-muted">Page {p.page} of {pages}</span>
              {p.page < pages && <Link href={qs({ ...p, page: p.page + 1 })} className={`${btn} border border-v2-line bg-white`}>Next →</Link>}
            </nav>
          )}
        </div>

        <aside className="flex flex-col gap-4">
          {d.waUrl && (
            <div className="v2-card p-5">
              <h2 className="v2-head text-lg font-bold">Get job alerts on WhatsApp</h2>
              <p className="mt-1 text-sm text-v2-muted">New roles shared in the community job groups, the same day they&apos;re posted.</p>
              <a href={d.waUrl} rel="noopener noreferrer" className={`${btn} mt-3 bg-v2-green text-white`}>Join job alerts</a>
            </div>
          )}
          <div className="v2-card p-5">
            <h2 className="v2-head text-lg font-bold">Hiring?</h2>
            <p className="mt-1 text-sm text-v2-muted">Reach Malayalee candidates across Abu Dhabi. Free for registered businesses.</p>
            <Link href="/jobs/new" className={`${btn} mt-3 bg-v2-brand text-white`}>Post a job</Link>
          </div>
          <div className="rounded-xl bg-v2-gold-tint p-4 text-sm text-[#6b4700]"><b>Stay safe:</b> genuine employers never ask for fees to apply. Report any listing that does.</div>
        </aside>
      </section>
    </main>
  );
}
