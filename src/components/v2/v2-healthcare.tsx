import { Suspense } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { getHealthcare, HC_PAGE_SIZE, type DoctorRow, type FacilityRow, type HcParams } from '@/components/v2/healthcare-data';
import { CompareBar, CompareToggle, NearestPrompt } from '@/components/v2/healthcare-client';
import { V2Map } from '@/components/v2/v2-map';
import { telLink, waLink } from '@/components/v2/v2-business-card';
import { v2FontVars } from '@/components/v2/fonts';

const ICONS: Record<string, string> = {
  stethoscope: 'M4 4v6a5 5 0 0 0 10 0V4M9 15v2a4 4 0 0 0 8 0v-3M17 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
  tooth: 'M7 3c-3 0-4 3-3 6l2 11c.3 1 1.7 1 2 0l1-6h2l1 6c.3 1 1.7 1 2 0l2-11c1-3 0-6-3-6-2 0-2 1-3 1s-1-1-3-1z',
  baby: 'M12 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 22v-7l-2-3 4-3h8l4 3-2 3v7',
  'heart-pulse': 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10zM7 11h3l1-2 2 4 1-2h3',
  bone: 'M7 7a2 2 0 1 1 3-1l5 5a2 2 0 1 1 1 3 2 2 0 1 1-3 1l-5-5a2 2 0 1 1-1-3z',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  droplet: 'M12 3c4 4 6 7 6 10a6 6 0 0 1-12 0c0-3 2-6 6-10z',
  venus: 'M12 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 14v7M9 18h6',
  leaf: 'M5 19c0-9 6-14 15-14 0 9-5 15-14 15M5 19l7-7',
  ear: 'M8 15c0-6 1-11 6-11a5 5 0 0 1 5 5c0 3-3 4-3 7a4 4 0 0 1-8 0',
};
const TONES: [string, string][] = [['#E3F4F6', '#0B6E7A'], ['#E6F0FF', '#1F4FD8'], ['#FFF4DC', '#8A5A00'], ['#FFECE6', '#B4421C'], ['#F1EBFF', '#6D3FD6'], ['#E7F5EE', '#0E7A53']];
const tone = (s: string) => TONES[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % TONES.length];
const LEVEL: Record<string, string> = { gp: 'GP', specialist: 'Specialist', consultant: 'Consultant' };
const FAC_TYPE_LABEL: Record<string, string> = { hospital: 'Hospital', clinic: 'Clinic', pharmacy: 'Pharmacy', lab: 'Lab' };
const btn = 'inline-flex min-h-11 items-center justify-center rounded-[10px] px-4 text-sm font-semibold';
const lbl = 'text-xs font-bold uppercase tracking-[.06em] text-v2-muted';
const chk = 'flex min-h-9 items-center gap-2.5 text-sm text-[#334155]';
const tag = 'rounded-md px-2 py-[3px] text-xs font-semibold';
const FORM = 'hc-filters';

function href(p: HcParams, patch: Partial<Record<string, string | string[] | number | boolean | null | undefined>>) {
  const m: Record<string, unknown> = {
    tab: p.tab, q: p.q, insurer: p.insurer, area: p.area, specialty: p.specialty, open: p.open, open24: p.open24, today: p.today, video: p.video, home: p.home,
    lang: p.langs, female: p.female, level: p.levels, er: p.er, svc: p.services, feeMin: p.feeMin, feeMax: p.feeMax, sort: p.sort, view: p.view, page: p.page, lat: p.lat, lng: p.lng, ...patch,
  };
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(m)) {
    if (v == null || v === false || v === '' || (Array.isArray(v) && !v.length)) continue;
    if (k === 'tab' && v === 'doctors') continue;
    if (k === 'sort' && v === 'best') continue;
    if (k === 'view' && v === 'list') continue;
    if (k === 'page' && Number(v) <= 1) continue;
    if (Array.isArray(v)) v.forEach((x) => q.append(k, String(x)));
    else q.set(k, v === true ? '1' : String(v));
  }
  if (!p.verified) { q.set('f', '1'); }
  const s = q.toString();
  return `/healthcare${s ? `?${s}` : ''}`;
}

const drName = (n: string) => (/^dr\.?\s/i.test(n) ? n : `Dr. ${n}`);
const initial = (n: string) => n.replace(/^dr\.?\s+/i, '').trim().charAt(0).toUpperCase();
const kmLabel = (d: number | null) => (d == null ? null : `${d < 10 ? d.toFixed(1) : Math.round(d)} km`);

function DoctorCard({ d }: { d: DoctorRow }) {
  const [bg, fg] = tone(d.specialty?.slug ?? d.name);
  const f = d.facilities[0];
  const insurers = [...new Set(d.facilities.flatMap((x) => x.insurers))];
  const wa = waLink(d.facilities.find((x) => x.whatsapp)?.whatsapp);
  const tel = telLink(d.facilities.find((x) => x.phone)?.phone);
  const profile = `/healthcare/doctors/${d.slug}`;
  const place = [f?.name, f?.area, kmLabel(d.dist)].filter(Boolean).join(' · ');
  return (
    <article className="v2-card flex flex-wrap gap-5 p-5">
      {d.photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={d.photo} alt="" className="size-[92px] flex-none rounded-full object-cover" />
      ) : (
        <span className="v2-head grid size-[92px] flex-none place-items-center rounded-full text-3xl font-extrabold" style={{ background: bg, color: fg }} aria-hidden="true">{initial(d.name)}</span>
      )}
      <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="v2-head text-[19px] font-bold"><Link href={profile} className="text-v2-ink hover:text-v2-teal">{drName(d.name)}</Link></h3>
          {d.verified && <span className={`${tag} bg-v2-green-tint text-v2-green`}>✓ DOH licensed</span>}
        </div>
        <span className="text-[15px] font-semibold text-v2-teal">{[d.specialty?.name, LEVEL[d.title]].filter(Boolean).join(' · ')}</span>
        {place && <span className="text-sm text-v2-muted">{place}</span>}
        <div className="mt-1 flex flex-wrap gap-1.5">
          {d.rating != null && <span className={`${tag} bg-v2-gold-tint text-[#6B4600]`}>★ {d.rating.toFixed(1)} ({d.ratingN})</span>}
          {d.yearsExp != null && <span className={`${tag} bg-[#F1F4F9] text-[#43506A]`}>{d.yearsExp} yrs experience</span>}
          {d.languages.length > 0 && <span className={`${tag} bg-[#F1F4F9] text-[#43506A]`}>{d.languages.join(' · ')}</span>}
          {insurers.length > 0 && <span className={`${tag} bg-v2-teal-tint text-v2-teal`}>Accepts {insurers.map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join(', ')}</span>}
          {d.video && <span className={`${tag} bg-[#F1EBFF] text-[#6D3FD6]`}>Video consult</span>}
          {d.home && <span className={`${tag} bg-[#F1EBFF] text-[#6D3FD6]`}>Home visit</span>}
        </div>
      </div>
      <div className="flex flex-[0_1_260px] flex-col gap-2 border-l border-[#EEF2F5] pl-4 max-md:border-l-0 max-md:pl-0">
        <span className={lbl}>Next available</span>
        {d.slots.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {d.slots.map((s) => (
              <Link key={s.at.toISOString()} href={`${profile}?slot=${encodeURIComponent(s.at.toISOString())}#book`} className="inline-flex min-h-9 items-center rounded-lg border border-[#9FD3DA] bg-white px-2.5 text-[13px] font-semibold text-v2-teal">{s.label}</Link>
            ))}
          </div>
        ) : (
          <span className="text-[13px] text-v2-muted">No online schedule — send a request and the clinic will reply.</span>
        )}
        {d.fee != null && <span className="text-[13px] text-v2-muted">Consultation from AED {d.fee}</span>}
        <Link href={`${profile}#book`} className={`${btn} bg-v2-teal text-white hover:bg-v2-teal-hover`}>Request appointment</Link>
        <div className="flex gap-2">
          {wa && <a href={wa} className="inline-flex min-h-9 flex-1 items-center justify-center rounded-[10px] bg-v2-green-tint text-[13px] font-semibold text-v2-green">WhatsApp</a>}
          {tel && <a href={tel} className="inline-flex min-h-9 flex-1 items-center justify-center rounded-[10px] border border-[#cbd3e3] text-[13px] font-semibold">Call</a>}
          <CompareToggle slug={d.slug} name={drName(d.name)} />
        </div>
      </div>
    </article>
  );
}

function FacilityCard({ f, i }: { f: FacilityRow; i: number }) {
  const [bg, fg] = TONES[i % TONES.length];
  const profile = `/healthcare/${f.type}/${f.slug}`;
  return (
    <article className="v2-card flex flex-col overflow-hidden">
      <div className="relative h-[110px]" style={{ background: bg }}>
        <span className={`${tag} absolute left-3 top-3 bg-white`} style={{ color: fg }}>{FAC_TYPE_LABEL[f.type]}</span>
        {f.er && <span className={`${tag} absolute right-3 top-3 bg-v2-red text-white`}>24h Emergency</span>}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-[18px]">
        <h3 className="v2-head text-lg font-bold"><Link href={profile} className="text-v2-ink hover:text-v2-teal">{f.name}</Link></h3>
        <span className="text-sm text-v2-muted">{[f.area && `${f.area}, Abu Dhabi`, kmLabel(f.dist)].filter(Boolean).join(' · ') || 'Abu Dhabi'}</span>
        <div className="flex flex-wrap gap-1.5">
          {f.verified && <span className={`${tag} bg-v2-green-tint text-v2-green`}>✓ DOH licensed</span>}
          {f.rating != null && <span className={`${tag} bg-v2-gold-tint text-[#6B4600]`}>★ {f.rating.toFixed(1)}</span>}
          {f.doctorCount > 0 && <span className={`${tag} bg-[#F1F4F9] text-[#43506A]`}>{f.doctorCount} {f.doctorCount === 1 ? 'doctor' : 'doctors'}</span>}
          {f.specialtyCount > 0 && <span className={`${tag} bg-[#F1F4F9] text-[#43506A]`}>{f.specialtyCount} {f.specialtyCount === 1 ? 'specialty' : 'specialties'}</span>}
        </div>
        <div className="mt-auto flex gap-2 pt-2.5">
          <Link href={`${profile}#doctors`} className={`${btn} flex-1 bg-v2-teal text-white hover:bg-v2-teal-hover`}>View doctors</Link>
          {f.latitude != null && f.longitude != null && (
            <a href={`https://www.google.com/maps/dir/?api=1&destination=${f.latitude},${f.longitude}`} className={`${btn} flex-1 border border-[#cbd3e3]`}>Directions</a>
          )}
        </div>
      </div>
    </article>
  );
}

export async function V2Healthcare({ parsed }: { parsed: HcParams }) {
  const p = parsed;
  const d = await getHealthcare(p);
  const a = d.avail;
  const isDoc = p.tab === 'doctors';
  const pages = Math.max(1, Math.ceil(d.total / HC_PAGE_SIZE));
  const tabName = p.tab === 'doctors' ? 'doctors' : p.tab;
  const filtersOn = !!(p.q || p.insurer || p.area || p.specialty || p.open || p.open24 || p.today || p.video || p.home || p.langs.length || p.female || p.levels.length || p.er || p.services.length || p.feeMin != null || p.feeMax != null);
  const resetHref = `/healthcare${p.tab !== 'doctors' ? `?tab=${p.tab}` : ''}`;
  const tabs: [string, 'doctors' | 'hospitals' | 'clinics', number][] = [['Doctors', 'doctors', d.counts.doctors], ['Hospitals', 'hospitals', d.counts.hospitals], ['Clinics', 'clinics', d.counts.clinics]];
  const sorts: [string, string][] = isDoc
    ? [['best', 'Best match'], ...(a.nearest ? [['nearest', 'Nearest']] : []), ['rating', 'Highest rated'], ['earliest', 'Earliest available'], ...(a.fee ? [['fee', 'Lowest fee']] : [])] as [string, string][]
    : [['best', 'Best match'], ...(a.nearest ? [['nearest', 'Nearest']] : []), ['rating', 'Highest rated']] as [string, string][];
  const sortNow = sorts.some(([v]) => v === p.sort) ? p.sort : 'best';
  const mapOk = d.pins.length > 0;

  return (
    <main id="main-content" className={`${v2FontVars} flex-1 bg-[#F4F8FB] text-v2-ink`}>
      <div className="bg-v2-red text-white">
        <div className="v2-wrap flex min-h-11 flex-wrap items-center gap-x-6 gap-y-1 py-2 text-sm">
          <b>Emergency?</b><span>Ambulance <b>998</b> · Police <b>999</b> · Civil Defence <b>997</b></span>
          {a.er && <Link href="/healthcare?tab=hospitals&er=1" className="ml-auto inline-flex min-h-11 items-center text-white underline">24-hour emergency departments →</Link>}
        </div>
      </div>

      <section className="bg-v2-teal-tint">
        <div className="v2-wrap flex flex-col gap-4 pb-9 pt-10">
          <nav aria-label="Breadcrumb" className="text-sm text-v2-muted"><Link href="/" className="text-v2-teal">Home</Link> / Healthcare</nav>
          <h1 className="v2-head text-[30px] font-extrabold leading-[1.1] md:text-[42px]">Hospitals, clinics &amp; doctors in Abu Dhabi</h1>
          <p className="text-[17px] text-[#334155]">Find doctors, compare hospitals and clinics, check insurance and request an appointment — all in one place.</p>
          <form id={FORM} action="/healthcare" method="get" className="flex max-w-[1000px] flex-wrap gap-2 rounded-2xl border border-[#CDE6EA] bg-white p-2">
            <input type="hidden" name="f" value="1" />
            <input type="hidden" name="tab" value={p.tab} />
            {p.view === 'map' && <input type="hidden" name="view" value="map" />}
            {p.specialty && <input type="hidden" name="specialty" value={p.specialty} />}
            {p.lat != null && p.lng != null && <><input type="hidden" name="lat" value={p.lat} /><input type="hidden" name="lng" value={p.lng} /></>}
            <label className="flex min-h-12 flex-[1_1_280px] items-center gap-2.5 px-3 text-v2-muted">
              <Search className="size-[18px]" aria-hidden="true" /><span className="sr-only">Search</span>
              <input name="q" type="search" defaultValue={p.q ?? ''} placeholder="Doctor, specialty, hospital or condition" className="w-full bg-transparent text-base text-v2-ink outline-none placeholder:text-v2-muted" />
            </label>
            {d.insurers.length > 0 && (
              <label className="flex items-center"><span className="sr-only">Insurance</span>
                <select name="insurer" defaultValue={p.insurer ?? ''} className="min-h-12 rounded-[10px] border border-v2-line bg-white px-3">
                  <option value="">Any insurance</option>{d.insurers.map((i) => <option key={i.slug} value={i.slug}>{i.name}</option>)}
                </select></label>
            )}
            {d.areas.length > 0 && (
              <label className="flex items-center"><span className="sr-only">Area</span>
                <select name="area" defaultValue={p.area ?? ''} className="min-h-12 rounded-[10px] border border-v2-line bg-white px-3">
                  <option value="">All Abu Dhabi</option>{d.areas.map((x) => <option key={x} value={x}>{x}</option>)}
                </select></label>
            )}
            <button type="submit" className="min-h-12 rounded-[10px] bg-v2-teal px-6 font-semibold text-white hover:bg-v2-teal-hover">Search</button>
          </form>
          {d.specialties.length > 0 && (
            <div className="mt-1.5 grid grid-cols-[repeat(auto-fit,minmax(128px,1fr))] gap-2.5">
              {d.specialties.map((s) => {
                const [bg, fg] = tone(s.slug);
                const on = p.specialty === s.slug;
                return (
                  <Link key={s.id} href={href({ ...p, tab: 'doctors' }, { tab: 'doctors', specialty: on ? null : s.slug, page: 1 })} aria-current={on ? "true" : undefined}
                    className={`flex min-h-11 flex-col items-center gap-2 rounded-[14px] border bg-white px-1.5 py-3.5 text-center text-v2-ink ${on ? 'border-v2-teal' : 'border-[#CDE6EA]'}`}>
                    <span className="grid size-11 place-items-center rounded-xl" style={{ background: bg, color: fg }}>
                      <svg viewBox="0 0 24 24" className="size-[22px] fill-none stroke-current" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[s.icon ?? ''] ?? ICONS.stethoscope} /></svg>
                    </span>
                    <span className="text-[13px] font-semibold">{s.name}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="v2-wrap pt-6">
        <div role="tablist" aria-label="Type" className="flex flex-wrap gap-1.5">
          {tabs.map(([name, key, n]) => (
            <Link key={key} role="tab" aria-selected={p.tab === key} href={href(p, { tab: key, page: 1, view: 'list', sort: 'best' })}
              className={`inline-flex min-h-11 items-center rounded-xl border px-5 text-[15px] font-bold ${p.tab === key ? 'border-v2-teal bg-v2-teal text-white' : 'border-[#CBD3E3] bg-white text-v2-ink'}`}>
              {name} <span className="ml-1 font-medium opacity-80">· {n}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="v2-wrap flex flex-wrap items-start gap-6 pb-[72px] pt-5">
        <aside id="filters" aria-label="Filters" className="v2-card flex max-w-[290px] flex-[1_1_260px] flex-col gap-5 p-5 max-md:order-2 max-md:max-w-none">
          <div className="flex items-center justify-between"><h2 className="v2-head text-[17px] font-bold">Filters</h2><Link href={resetHref} className="inline-flex min-h-11 items-center text-[13px] font-semibold text-v2-teal">Reset</Link></div>
          {(a.open || a.today || (isDoc && (a.video || a.home))) && (
            <fieldset className="flex flex-col gap-1"><legend className={`${lbl} mb-1`}>Availability</legend>
              {a.open && <label className={chk}><input form={FORM} type="checkbox" name="open" value="1" defaultChecked={p.open} className="size-[18px] accent-[#0b6e7a]" />Open now</label>}
              {a.er && <label className={chk}><input form={FORM} type="checkbox" name="open24" value="1" defaultChecked={p.open24} className="size-[18px] accent-[#0b6e7a]" />Open 24 hours</label>}
              {isDoc && a.today && <label className={chk}><input form={FORM} type="checkbox" name="today" value="1" defaultChecked={p.today} className="size-[18px] accent-[#0b6e7a]" />Available today</label>}
              {isDoc && a.video && <label className={chk}><input form={FORM} type="checkbox" name="video" value="1" defaultChecked={p.video} className="size-[18px] accent-[#0b6e7a]" />Video consultation</label>}
              {isDoc && a.home && <label className={chk}><input form={FORM} type="checkbox" name="home" value="1" defaultChecked={p.home} className="size-[18px] accent-[#0b6e7a]" />Home visit</label>}
            </fieldset>
          )}
          {isDoc && a.langs.length > 0 && (
            <fieldset className="flex flex-col gap-1"><legend className={`${lbl} mb-1`}>Languages</legend>
              {a.langs.map((l) => <label key={l} className={chk}><input form={FORM} type="checkbox" name="lang" value={l} defaultChecked={p.langs.some((x) => x.toLowerCase() === l.toLowerCase())} className="size-[18px] accent-[#0b6e7a]" />{l}</label>)}
            </fieldset>
          )}
          {isDoc && (a.female || a.levels.length > 0) && (
            <fieldset className="flex flex-col gap-1"><legend className={`${lbl} mb-1`}>Doctor</legend>
              {a.female && <label className={chk}><input form={FORM} type="checkbox" name="female" value="1" defaultChecked={p.female} className="size-[18px] accent-[#0b6e7a]" />Female doctor</label>}
              {a.levels.map(([v, name]) => <label key={v} className={chk}><input form={FORM} type="checkbox" name="level" value={v} defaultChecked={p.levels.includes(v)} className="size-[18px] accent-[#0b6e7a]" />{name}</label>)}
            </fieldset>
          )}
          {(a.er || a.services.length > 0) && (
            <fieldset className="flex flex-col gap-1"><legend className={`${lbl} mb-1`}>Facility</legend>
              {a.er && <label className={chk}><input form={FORM} type="checkbox" name="er" value="1" defaultChecked={p.er} className="size-[18px] accent-[#0b6e7a]" />Emergency department</label>}
              {a.services.map(([v, name]) => <label key={v} className={chk}><input form={FORM} type="checkbox" name="svc" value={v} defaultChecked={p.services.includes(v)} className="size-[18px] accent-[#0b6e7a]" />{name}</label>)}
            </fieldset>
          )}
          {isDoc && a.fee && (
            <fieldset className="flex flex-col gap-2"><legend className={`${lbl} mb-1`}>Consultation fee</legend>
              <div className="flex gap-2">
                <input form={FORM} name="feeMin" type="number" min={0} inputMode="numeric" aria-label="Min fee" placeholder="Min AED" defaultValue={p.feeMin} className="min-h-11 w-1/2 rounded-[10px] border border-[#CBD3E3] p-2.5 text-sm" />
                <input form={FORM} name="feeMax" type="number" min={0} inputMode="numeric" aria-label="Max fee" placeholder="Max AED" defaultValue={p.feeMax} className="min-h-11 w-1/2 rounded-[10px] border border-[#CBD3E3] p-2.5 text-sm" />
              </div>
            </fieldset>
          )}
          {a.unverified && <label className={`${chk} border-t border-[#EEF2F5] pt-3.5 font-semibold`}><input form={FORM} type="checkbox" name="verified" value="1" defaultChecked={p.verified} className="size-[18px] accent-[#0b6e7a]" />DOH-licence verified only</label>}
          <button form={FORM} type="submit" className={`${btn} bg-v2-teal text-white hover:bg-v2-teal-hover`}>Apply filters</button>
        </aside>

        <div className="flex min-w-0 flex-[999_1_640px] flex-col gap-3.5">
          <div className="v2-card flex flex-wrap items-center gap-2.5 px-3.5 py-3">
            <span className="flex-1 text-sm text-[#43506A]"><b className="text-v2-ink">{d.total} {d.total === 1 ? tabName.replace(/s$/, '') : tabName}</b>{p.verified && a.unverified ? ' · DOH verified' : ''}</span>
            <label className="flex items-center gap-2 text-sm text-[#43506A]">Sort
              <select form={FORM} name="sort" defaultValue={sortNow} className="min-h-11 rounded-lg border border-[#CBD3E3] bg-white px-2.5">
                {sorts.map(([v, name]) => <option key={v} value={v}>{name}</option>)}
              </select>
            </label>
            <button form={FORM} type="submit" className={`${btn} border border-[#cbd3e3]`}>Apply</button>
            <a href="#filters" className="inline-flex min-h-11 items-center rounded-lg border border-[#cbd3e3] px-3 text-sm font-semibold md:hidden">Filters ↓</a>
            {(mapOk || p.view === 'map') && (
              <Link href={href(p, { view: p.view === 'map' ? 'list' : 'map', page: 1 })} className="inline-flex min-h-11 items-center rounded-lg bg-v2-teal-tint px-3 text-sm font-semibold text-v2-teal">{p.view === 'map' ? 'List view' : 'Map view'}</Link>
            )}
          </div>
          <Suspense fallback={null}><NearestPrompt /></Suspense>

          {d.total === 0 ? (
            <div className="v2-card flex flex-col items-center gap-3 p-10 text-center">
              {!d.anyData ? (
                <>
                  <h2 className="v2-head text-xl font-bold">Healthcare listings are coming soon</h2>
                  <p className="max-w-md text-v2-muted">We are adding verified hospitals, clinics and doctors in Abu Dhabi. In an emergency call <b>998</b>. Meanwhile you can browse healthcare businesses in the directory.</p>
                  <Link href="/business-directory?category=healthcare" className={`${btn} bg-v2-teal text-white`}>Browse healthcare businesses</Link>
                </>
              ) : (
                <>
                  <h2 className="v2-head text-xl font-bold">No {tabName} match your filters</h2>
                  <p className="max-w-md text-v2-muted">{filtersOn ? 'Try a different search or area, or clear the filters.' : `No ${tabName} are listed yet.`}</p>
                  {filtersOn && <Link href={resetHref} className={`${btn} bg-v2-teal text-white`}>Clear filters</Link>}
                </>
              )}
            </div>
          ) : p.view === 'map' ? (
            <div className="grid gap-4 md:grid-cols-[320px_1fr]">
              <div className="flex max-h-[480px] flex-col gap-2 overflow-auto">
                {isDoc
                  ? (d.rows as DoctorRow[]).map((r) => <Link key={r.id} href={`/healthcare/doctors/${r.slug}`} className="v2-card flex min-h-11 flex-col p-3"><b className="v2-head text-sm">{drName(r.name)}</b><span className="text-xs text-v2-muted">{r.specialty?.name}</span></Link>)
                  : (d.rows as FacilityRow[]).map((r) => <Link key={r.id} href={`/healthcare/${r.type}/${r.slug}`} className="v2-card flex min-h-11 flex-col p-3"><b className="v2-head text-sm">{r.name}</b><span className="text-xs text-v2-muted">{r.area}</span></Link>)}
              </div>
              {mapOk ? <V2Map pins={d.pins} /> : <div className="v2-card grid place-items-center p-10 text-sm text-v2-muted">No map locations for these results yet.</div>}
            </div>
          ) : isDoc ? (
            (d.rows as DoctorRow[]).map((r) => <DoctorCard key={r.id} d={r} />)
          ) : (
            <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-4">{(d.rows as FacilityRow[]).map((r, i) => <FacilityCard key={r.id} f={r} i={i} />)}</div>
          )}

          {p.view !== 'map' && pages > 1 && (
            <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-2">
              {p.page > 1 && <Link href={href(p, { page: p.page - 1 })} className={`${btn} border border-v2-line bg-white`}>← Previous</Link>}
              <span className="px-3 text-sm text-v2-muted">Page {p.page} of {pages}</span>
              {p.page < pages && <Link href={href(p, { page: p.page + 1 })} className={`${btn} border border-v2-line bg-white`}>Next →</Link>}
            </nav>
          )}

          {isDoc && <CompareBar />}

          <div className="mt-2 flex flex-wrap gap-4">
            <div className="flex flex-[1_1_300px] flex-col gap-2 rounded-2xl bg-v2-teal-tint p-[22px]"><b className="text-v2-teal-hover">Every listing is checked</b><span className="text-sm leading-relaxed text-[#1F3B42]">Doctors show a DOH licence check, and facilities a verified address and phone. Information here doesn&apos;t replace medical advice. In an emergency call 998.</span></div>
            <div className="flex flex-[1_1_300px] flex-col gap-2.5 rounded-2xl bg-v2-navy p-[22px] text-white"><b>Doctor or clinic owner?</b><span className="text-sm text-[#C7D0E6]">List your practice free and let the community book with you.</span><Link href="/contact" className="inline-flex min-h-11 items-center self-start rounded-[10px] bg-v2-gold px-[18px] font-bold text-v2-navy">List your practice</Link></div>
          </div>
        </div>
      </section>
    </main>
  );
}
