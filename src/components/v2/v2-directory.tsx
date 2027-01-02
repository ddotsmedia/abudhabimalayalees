import Link from 'next/link';
import { Pager } from '@/components/ui/pager';
import { LayoutGrid, List, Map as MapIcon, Search, MapPin, Utensils, Stethoscope, Building2, Scissors, FileText, Briefcase, QrCode, Megaphone } from 'lucide-react';
import { getDirectory, parseParams, PAGE_SIZE, type DirectoryParams } from '@/components/v2/directory-data';
import { BusinessCard, initial, waLink, telLink, CAT_LABEL } from '@/components/v2/v2-business-card';
import { V2Map } from '@/components/v2/v2-map';
import { listNotices } from '@/lib/notices';
import { v2FontVars } from '@/components/v2/fonts';


function href(p: DirectoryParams, patch: Partial<Record<keyof DirectoryParams, string | number | boolean | undefined | null>>) {
  const m = { ...p, ...patch } as Record<string, unknown>;
  const q = new URLSearchParams();
  if (m.search) q.set('search', String(m.search));
  if (m.area) q.set('area', String(m.area));
  if (m.category) q.set('category', String(m.category));
  if (m.verified) q.set('verified', '1');
  if (m.open) q.set('open', '1');
  if (m.wa) q.set('wa', '1');
  if (m.sort && m.sort !== 'recommended') q.set('sort', String(m.sort));
  if (m.view && m.view !== 'grid') q.set('view', String(m.view));
  if (m.page && Number(m.page) > 1) q.set('page', String(m.page));
  const s = q.toString();
  return `/business-directory${s ? `?${s}` : ''}`;
}

function tileLook(name: string) {
  if (/food|beverage|restaurant/i.test(name)) return [Utensils, 'bg-[#FFECE6] text-[#B4421C]'] as const;
  if (/health|medical/i.test(name)) return [Stethoscope, 'bg-v2-teal-tint text-v2-teal'] as const;
  if (/real|property/i.test(name)) return [Building2, 'bg-[#F1EBFF] text-[#6D3FD6]'] as const;
  if (/salon|spa|beauty/i.test(name)) return [Scissors, 'bg-[#FCE7F0] text-[#A31D57]'] as const;
  if (/typing|document/i.test(name)) return [FileText, 'bg-[#E6F0FF] text-v2-brand'] as const;
  return [Briefcase, 'bg-[#E6F0FF] text-v2-brand'] as const;
}

export async function V2Directory({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const p = parseParams(searchParams);
  const [d, needs] = await Promise.all([getDirectory(p), listNotices({ kind: 'service', page: 1 })]);
  const filtered = !!(p.search || p.area || p.category || p.verified || p.open || p.wa);
  const pages = Math.max(1, Math.ceil(d.total / PAGE_SIZE));
  const now = Date.now();
  const pills: [string, string][] = [];
  if (p.category) pills.push([d.activeCategory ?? p.category, href(p, { category: undefined, page: 1 })]);
  if (p.area) pills.push([p.area, href(p, { area: undefined, page: 1 })]);
  if (p.search) pills.push([`“${p.search}”`, href(p, { search: undefined, page: 1 })]);
  if (p.verified) pills.push(['Verified only', href(p, { verified: false, page: 1 })]);
  if (p.open) pills.push(['Open now', href(p, { open: false, page: 1 })]);
  if (p.wa) pills.push(['Has WhatsApp', href(p, { wa: false, page: 1 })]);
  const chips: [string, boolean, string][] = [
    ['Open now', !!p.open, href(p, { open: !p.open, page: 1 })],
    ['Has WhatsApp', !!p.wa, href(p, { wa: !p.wa, page: 1 })],
    ...d.areas.slice(0, 4).map((a): [string, boolean, string] => [a, p.area === a, href(p, { area: p.area === a ? undefined : a, page: 1 })]),
  ];
  const pins = d.rows.filter((r) => r.latitude != null && r.longitude != null).map((r) => ({ id: r.id, name: r.name, latitude: r.latitude as number, longitude: r.longitude as number }));
  const btn = 'inline-flex min-h-11 items-center justify-center rounded-[10px] px-4 text-sm font-semibold';

  return (
    <main id="main-content" className={`${v2FontVars} flex-1 bg-v2-ground text-v2-ink`}>
      <section className="border-b border-v2-line bg-[#EEF3FF]">
        <div className="v2-wrap py-10">
          <nav aria-label="Breadcrumb" className="text-sm text-v2-muted"><Link href="/" className="text-v2-brand underline underline-offset-2">Home</Link> / Businesses</nav>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <h1 className="v2-head text-[30px] font-extrabold md:text-4xl">Find trusted businesses in Abu Dhabi</h1>
            <Link href="/business-register" className={`${btn} w-full bg-[#f0b440] text-v2-navy hover:brightness-95 sm:w-auto`}>+ Register your business — free</Link>
          </div>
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

      <nav aria-label="Quick filters" className="v2-wrap flex flex-wrap gap-2 pt-6">
        {chips.map(([label, on, to]) => (
          <Link key={label} href={to} aria-current={on ? 'true' : undefined} className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold ${on ? 'border-v2-brand bg-v2-brand text-white' : 'border-[#cbd3e3] bg-white'}`}>{label}</Link>
        ))}
      </nav>

      {d.tiles.length > 0 && (
        <section className="v2-wrap pt-8">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {d.tiles.map((t) => { const [Icon, tint] = tileLook(t.name); return (
              <Link key={t.slug} href={href(p, { category: p.category === t.slug ? undefined : t.slug, page: 1 })} aria-current={p.category === t.slug ? "true" : undefined}
                className={`v2-card flex min-h-[96px] flex-col items-center justify-center gap-2 px-3 py-4 text-center text-sm font-semibold transition-shadow hover:shadow-md ${p.category === t.slug ? 'border-v2-brand text-v2-brand' : ''}`}>
                <span className={`grid size-11 place-items-center rounded-xl ${tint}`}><Icon className="size-6" aria-hidden="true" /></span>
                <span>{t.name} {t.n > 0 && <span className="text-v2-muted">{t.n}</span>}</span>
              </Link>
            ); })}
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
            {d.rows.map((r) => <BusinessCard key={r.id} r={r} now={now} />)}
          </div>
        )}

        {p.view !== 'map' && pages > 1 && (
          <Pager page={p.page} totalPages={pages} href={href(p, { page: 1 })} className="mt-8" />
        )}

        <div className="mt-10 rounded-2xl bg-[#FFF3DF] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="v2-head flex items-center gap-2 text-xl font-bold"><Megaphone className="size-5" aria-hidden="true" />Can’t find a service?</h2><p className="mt-1 text-v2-muted">Tell us what you need. It shows here after our team checks it.</p></div>
            <Link href="/notices/new?type=service" className={`${btn} bg-v2-brand text-white`}>Post your need</Link>
          </div>
          {needs.rows.length > 0 && (
            <>
              <ul className="mt-4 grid gap-3 md:grid-cols-3">
                {needs.rows.slice(0, 3).map((n) => <li key={n.id} className="v2-card p-4"><b className="v2-head block break-words">{n.title}</b><p className="mt-1 line-clamp-3 text-sm break-words text-v2-muted">{n.details}</p></li>)}
              </ul>
              <p className="mt-3 text-sm">Can you help? <a href="tel:+971558984588" className="font-semibold text-v2-brand underline">Call our team</a> · <Link href="/notices?type=service" className="font-semibold text-v2-brand underline">See all</Link></p>
            </>
          )}
        </div>

        <p className="mt-4 flex items-center gap-2 text-sm text-v2-muted"><QrCode className="size-5" aria-hidden="true" />Business owners: open your business page to print your QR poster.</p>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-v2-navy p-8 text-white">
          <div><h2 className="v2-head text-xl font-bold">Is your business missing?</h2><p className="mt-1 text-[#c7d0e6]">List it free. Verified listings get a badge, photos, and WhatsApp enquiries.</p></div>
          <Link href="/business-register" className={`${btn} bg-white text-v2-navy`}>Add your business</Link>
        </div>
      </section>
    </main>
  );
}
