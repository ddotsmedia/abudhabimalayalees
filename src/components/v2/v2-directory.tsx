import Link from 'next/link';
import { LayoutGrid, List, Map as MapIcon, Search, MapPin, Phone, Navigation } from 'lucide-react';
import { getDirectory, parseParams, PAGE_SIZE, type DirectoryParams } from '@/components/v2/directory-data';
import { V2Map } from '@/components/v2/v2-map';
import { v2FontVars } from '@/components/v2/fonts';

const CAT_LABEL: Record<string, string> = {
  restaurant: 'Restaurant', grocery: 'Grocery', medical: 'Healthcare', travel: 'Travel', catering: 'Catering', typing: 'Typing & PRO', salon: 'Salon', retail: 'Retail',
  services: 'Services', education: 'Education', realestate: 'Real estate', automotive: 'Automotive', finance: 'Finance', other: 'Business',
};
const DAY = 24 * 60 * 60 * 1000;

function href(p: DirectoryParams, patch: Partial<Record<keyof DirectoryParams, string | number | boolean | undefined | null>>) {
  const m = { ...p, ...patch } as Record<string, unknown>;
  const q = new URLSearchParams();
  if (m.search) q.set('search', String(m.search));
  if (m.area) q.set('area', String(m.area));
  if (m.category) q.set('category', String(m.category));
  if (m.verified) q.set('verified', '1');
  if (m.sort && m.sort !== 'recommended') q.set('sort', String(m.sort));
  if (m.view && m.view !== 'grid') q.set('view', String(m.view));
  if (m.page && Number(m.page) > 1) q.set('page', String(m.page));
  const s = q.toString();
  return `/business-directory${s ? `?${s}` : ''}`;
}
const initial = (n: string) => n.trim().charAt(0).toUpperCase();
const waLink = (n?: string | null) => (n && n.replace(/\D/g, '') ? `https://wa.me/${n.replace(/\D/g, '')}` : null);
const telLink = (n?: string | null) => (n && n.replace(/[^\d+]/g, '') ? `tel:${n.replace(/[^\d+]/g, '')}` : null);

export async function V2Directory({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const p = parseParams(searchParams);
  const d = await getDirectory(p);
  const filtered = !!(p.search || p.area || p.category || p.verified);
  const pages = Math.max(1, Math.ceil(d.total / PAGE_SIZE));
  const now = Date.now();
  const pills: [string, string][] = [];
  if (p.category) pills.push([d.activeCategory ?? p.category, href(p, { category: undefined, page: 1 })]);
  if (p.area) pills.push([p.area, href(p, { area: undefined, page: 1 })]);
  if (p.search) pills.push([`“${p.search}”`, href(p, { search: undefined, page: 1 })]);
  if (p.verified) pills.push(['Verified only', href(p, { verified: false, page: 1 })]);
  const pins = d.rows.filter((r) => r.latitude != null && r.longitude != null).map((r) => ({ id: r.id, name: r.name, latitude: r.latitude as number, longitude: r.longitude as number }));
  const btn = 'inline-flex min-h-11 items-center justify-center rounded-[10px] px-4 text-sm font-semibold';

  return (
    <main id="main-content" className={`${v2FontVars} flex-1 bg-v2-ground text-v2-ink`}>
      <section className="border-b border-v2-line bg-[#EEF3FF]">
        <div className="v2-wrap py-10">
          <nav aria-label="Breadcrumb" className="text-sm text-v2-muted"><Link href="/" className="text-v2-brand">Home</Link> / Businesses</nav>
          <h1 className="v2-head mt-2 text-[30px] font-extrabold md:text-4xl">Find trusted businesses in Abu Dhabi</h1>
          <form action="/business-directory" method="get" className="mt-6 flex max-w-[760px] flex-wrap gap-2 rounded-2xl bg-white p-2">
            <label className="flex min-h-11 flex-1 basis-[220px] items-center gap-2 px-3 text-v2-muted">
              <Search className="size-5" aria-hidden="true" /><span className="sr-only">Search businesses</span>
              <input name="search" type="search" defaultValue={p.search ?? ''} placeholder="Clinic, restaurant, typing centre…" className="w-full bg-transparent text-[15px] text-v2-ink outline-none placeholder:text-v2-muted" />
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
            {p.category && <input type="hidden" name="category" value={p.category} />}
            {p.verified && <input type="hidden" name="verified" value="1" />}
            <button type="submit" className={`${btn} bg-v2-brand text-white hover:bg-v2-brand-hover`}>Search</button>
          </form>
        </div>
      </section>

      {d.tiles.length > 0 && (
        <section className="v2-wrap pt-8">
          <div className="flex flex-wrap gap-3">
            {d.tiles.map((t) => (
              <Link key={t.slug} href={href(p, { category: p.category === t.slug ? undefined : t.slug, page: 1 })} aria-pressed={p.category === t.slug}
                className={`v2-card inline-flex min-h-11 items-center gap-2 px-4 text-sm font-semibold ${p.category === t.slug ? 'border-v2-brand text-v2-brand' : ''}`}>
                {t.name}{t.n > 0 && <span className="text-v2-muted">{t.n}</span>}
              </Link>
            ))}
          </div>
        </section>
      )}

      {d.featured.length > 0 && !filtered && (
        <section className="v2-wrap pt-8">
          <h2 className="v2-head text-[22px] font-bold">Featured this week</h2>
          <p className="text-sm text-v2-muted">Verified &amp; community-recommended</p>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {d.featured.map((f) => (
              <Link key={f.id} href={`/business-directory/${f.id}`} className="v2-card flex min-h-11 items-center gap-3 p-4">
                <span className="v2-head grid size-12 place-items-center rounded-xl bg-[#E6F0FF] text-lg font-bold text-v2-brand">{initial(f.name)}</span>
                <span><b className="v2-head block">{f.name}</b><span className="text-[13px] text-v2-muted">{[CAT_LABEL[f.category] ?? 'Business', f.area].filter(Boolean).join(' · ')}</span></span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="v2-wrap py-8">
        <form action="/business-directory" method="get" className="v2-card flex flex-wrap items-center gap-3 p-4">
          <span className="text-sm"><b>{d.total} {d.total === 1 ? 'business' : 'businesses'}</b></span>
          <span className="flex flex-1 flex-wrap gap-2">
            {pills.map(([label, to]) => (
              <Link key={label} href={to} aria-label={`Remove filter ${label}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#E6F0FF] px-3 text-sm font-medium text-v2-brand">{label} <span aria-hidden="true">×</span></Link>
            ))}
          </span>
          {p.search && <input type="hidden" name="search" value={p.search} />}
          {p.area && <input type="hidden" name="area" value={p.area} />}
          {p.category && <input type="hidden" name="category" value={p.category} />}
          {p.view !== 'grid' && <input type="hidden" name="view" value={p.view} />}
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="verified" value="1" defaultChecked={p.verified} className="size-5" /> Verified only</label>
          <label className="flex items-center gap-2 text-sm">Sort
            <select name="sort" defaultValue={p.sort} className="min-h-11 rounded-lg border border-v2-line bg-white px-2">
              <option value="recommended">Recommended</option><option value="newest">Newest</option><option value="az">A–Z</option>
            </select>
          </label>
          <button type="submit" className={`${btn} border border-[#cbd3e3]`}>Apply</button>
          <div role="group" aria-label="View" className="flex gap-1">
            {([['grid', LayoutGrid, 'Grid'], ['list', List, 'List'], ...(d.hasCoords ? [['map', MapIcon, 'Map']] : [])] as [string, typeof List, string][]).map(([v, Icon, label]) => (
              <Link key={v} href={href(p, { view: v, page: 1 })} aria-current={p.view === v ? 'true' : undefined} aria-label={`${label} view`}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold ${p.view === v ? 'bg-v2-brand text-white' : 'border border-v2-line'}`}><Icon className="size-4" aria-hidden="true" />{label}</Link>
            ))}
          </div>
        </form>

        {d.rows.length === 0 ? (
          <div className="v2-card mt-6 flex flex-col items-center gap-3 p-10 text-center">
            <h2 className="v2-head text-xl font-bold">{filtered ? 'No businesses match your filters' : 'No businesses listed yet'}</h2>
            <p className="max-w-md text-v2-muted">{filtered ? 'Try a different search or area, or clear the filters.' : 'Be the first to list your business — it is free.'}</p>
            {filtered ? <Link href="/business-directory" className={`${btn} bg-v2-brand text-white`}>Clear filters</Link> : <Link href="/business-register" className={`${btn} bg-v2-brand text-white`}>Add your business</Link>}
          </div>
        ) : p.view === 'map' ? (
          <div className="mt-6 grid gap-4 md:grid-cols-[320px_1fr]">
            <div className="flex max-h-[480px] flex-col gap-2 overflow-auto">
              {d.rows.map((r) => <Link key={r.id} href={`/business-directory/${r.id}`} className="v2-card flex min-h-11 flex-col p-3"><b className="v2-head text-sm">{r.name}</b><span className="text-xs text-v2-muted">{CAT_LABEL[r.category] ?? 'Business'}</span></Link>)}
            </div>
            <V2Map pins={pins} />
          </div>
        ) : p.view === 'list' ? (
          <div className="mt-6 flex flex-col gap-3">
            {d.rows.map((r) => (
              <article key={r.id} className="v2-card flex flex-wrap items-center gap-4 p-4">
                <span className="v2-head grid size-12 shrink-0 place-items-center rounded-xl bg-[#E6F0FF] text-lg font-bold text-v2-brand">{initial(r.name)}</span>
                <div className="min-w-0 flex-1"><h3 className="v2-head truncate font-bold">{r.name}</h3><span className="text-[13px] text-v2-muted">{[CAT_LABEL[r.category] ?? 'Business', r.area].filter(Boolean).join(' · ')}</span></div>
                {waLink(r.whatsapp) && <a href={waLink(r.whatsapp) as string} className={`${btn} border border-[#cbd3e3]`}>WhatsApp</a>}
                <Link href={`/business-directory/${r.id}`} className={`${btn} bg-v2-brand text-white`}>View</Link>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {d.rows.map((r) => {
              const isNew = now - r.createdAt.getTime() < 30 * DAY;
              return (
                <article key={r.id} className="v2-card overflow-hidden">
                  <div className="relative h-[110px] bg-[#E6F0FF]" style={r.coverImageUrl ? { backgroundImage: `url(${r.coverImageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}>
                    {isNew && <span className="absolute left-3 top-3 rounded-full bg-v2-gold px-2.5 py-1 text-xs font-bold text-v2-ink">NEW</span>}
                  </div>
                  <div className="flex flex-col gap-3 p-4">
                    <div className="flex items-center gap-3">
                      <span className="v2-head grid size-11 shrink-0 place-items-center rounded-xl bg-[#E6F0FF] text-lg font-bold text-v2-brand">{initial(r.name)}</span>
                      <div className="min-w-0"><h3 className="v2-head truncate font-bold">{r.name}</h3><span className="text-[13px] text-v2-muted">{[CAT_LABEL[r.category] ?? 'Business', r.area].filter(Boolean).join(' · ')}</span></div>
                    </div>
                    {r.verified && <span className="w-fit rounded-full bg-v2-green-tint px-2.5 py-1 text-xs font-semibold text-v2-green">✓ Verified</span>}
                    <div className="flex flex-wrap gap-2">
                      {telLink(r.phone) && <a href={telLink(r.phone) as string} aria-label="Call" className="grid size-11 place-items-center rounded-[10px] border border-v2-line"><Phone className="size-[18px]" aria-hidden="true" /></a>}
                      {r.latitude != null && r.longitude != null && <a href={`https://www.google.com/maps/dir/?api=1&destination=${r.latitude},${r.longitude}`} aria-label="Directions" className="grid size-11 place-items-center rounded-[10px] border border-v2-line"><Navigation className="size-[18px]" aria-hidden="true" /></a>}
                      {waLink(r.whatsapp) && <a href={waLink(r.whatsapp) as string} className={`${btn} border border-[#cbd3e3]`}>WhatsApp</a>}
                      <Link href={`/business-directory/${r.id}`} className={`${btn} bg-v2-brand text-white hover:bg-v2-brand-hover`}>View</Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {p.view !== 'map' && pages > 1 && (
          <nav aria-label="Pagination" className="mt-8 flex flex-wrap items-center justify-center gap-2">
            {p.page > 1 && <Link href={href(p, { page: p.page - 1 })} className={`${btn} border border-v2-line bg-white`}>← Previous</Link>}
            <span className="px-3 text-sm text-v2-muted">Page {p.page} of {pages}</span>
            {p.page < pages && <Link href={href(p, { page: p.page + 1 })} className={`${btn} border border-v2-line bg-white`}>Next →</Link>}
          </nav>
        )}

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-v2-navy p-8 text-white">
          <div><h2 className="v2-head text-xl font-bold">Is your business missing?</h2><p className="mt-1 text-[#c7d0e6]">List it free. Verified listings get a badge, photos, and WhatsApp enquiries.</p></div>
          <Link href="/business-register" className={`${btn} bg-white text-v2-navy`}>Add your business</Link>
        </div>
      </section>
    </main>
  );
}
