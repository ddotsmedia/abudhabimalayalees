import { and, eq, sql } from 'drizzle-orm';
import { db } from '@/server/db';
import { doctors, doctorFacilities, healthcareFacilities, healthcareReviews, insurers, specialties } from '@/server/db/schema';
import { hasSchedule, isOpenNow, upcomingSlots, type Slot } from '@/lib/healthcare/schedule';

export const HC_PAGE_SIZE = 12;
export type Tab = 'doctors' | 'hospitals' | 'clinics';
export type HcSort = 'best' | 'nearest' | 'rating' | 'earliest' | 'fee';
export type HcView = 'list' | 'map';
export const SERVICE_FILTERS: [string, string][] = [['pharmacy', 'Pharmacy on site'], ['lab', 'Lab & radiology'], ['parking', 'Parking']];
const LEVELS: [string, string][] = [['consultant', 'Consultant'], ['specialist', 'Specialist'], ['gp', 'General practitioner']];

export type HcParams = {
  tab: Tab; q?: string; insurer?: string; area?: string; specialty?: string;
  open: boolean; open24: boolean; today: boolean; video: boolean; home: boolean;
  langs: string[]; female: boolean; levels: string[]; er: boolean; services: string[];
  feeMin?: number; feeMax?: number; verified: boolean; sort: HcSort; view: HcView; page: number; lat?: number; lng?: number;
};

export function parseHcParams(sp: Record<string, string | string[] | undefined>): HcParams {
  const all = (k: string) => (Array.isArray(sp[k]) ? (sp[k] as string[]) : sp[k] != null ? [sp[k] as string] : []).map((s) => s.trim().slice(0, 80)).filter(Boolean);
  const one = (k: string) => all(k)[0];
  const num = (k: string) => { const n = Number(one(k)); return one(k) && Number.isFinite(n) ? n : undefined; };
  const tab = one('tab');
  const sort = one('sort');
  const page = Number(one('page'));
  return {
    tab: tab === 'hospitals' || tab === 'clinics' ? tab : 'doctors',
    q: one('q')?.slice(0, 100), insurer: one('insurer'), area: one('area'), specialty: one('specialty'),
    open: one('open') === '1', open24: one('open24') === '1', today: one('today') === '1', video: one('video') === '1', home: one('home') === '1',
    langs: all('lang').slice(0, 6), female: one('female') === '1', levels: all('level').filter((l) => LEVELS.some(([v]) => v === l)),
    er: one('er') === '1', services: all('svc').filter((s) => SERVICE_FILTERS.some(([v]) => v === s)),
    feeMin: num('feeMin'), feeMax: num('feeMax'),
    // filter forms send f=1 so an unticked "verified only" box means "include unverified"; plain links default to verified-only
    verified: one('f') ? one('verified') === '1' : true,
    sort: sort === 'nearest' || sort === 'rating' || sort === 'earliest' || sort === 'fee' ? sort : 'best',
    view: one('view') === 'map' ? 'map' : 'list',
    page: Number.isInteger(page) && page > 0 ? page : 1,
    lat: num('lat'), lng: num('lng'),
  };
}

type Fac = {
  id: string; slug: string; type: 'hospital' | 'clinic' | 'pharmacy' | 'lab'; name: string; area: string | null; address: string | null;
  latitude: number | null; longitude: number | null; phone: string | null; whatsapp: string | null; er: boolean; services: string[]; insurers: string[];
  hours: unknown; verified: boolean; rating: number | null; ratingN: number;
};
export type DoctorRow = {
  id: string; slug: string; name: string; photo: string | null; gender: string | null; title: 'gp' | 'specialist' | 'consultant';
  specialty: { slug: string; name: string } | null; sub: string[]; quals: string | null; about: string | null; yearsExp: number | null; languages: string[];
  video: boolean; home: boolean; fee: number | null; verified: boolean; rating: number | null; ratingN: number;
  facilities: (Fac & { schedule: unknown })[]; slots: Slot[]; dist: number | null;
};
export type FacilityRow = Fac & { doctorCount: number; specialtyCount: number; specialtySlugs: string[]; doctorNames: string[]; dist: number | null };

const km = (a: number, b: number, c: number, d: number) => {
  const r = (x: number) => (x * Math.PI) / 180;
  const h = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
};
const lc = (s: string | null | undefined) => (s ?? '').toLowerCase();
const nearestKm = (p: HcParams, fs: { latitude: number | null; longitude: number | null }[]) => {
  if (p.lat == null || p.lng == null) return null;
  const ds = fs.filter((f) => f.latitude != null && f.longitude != null).map((f) => km(p.lat as number, p.lng as number, f.latitude as number, f.longitude as number));
  return ds.length ? Math.min(...ds) : null;
};

async function load() {
  const [docRows, facRows, links, specRows, insRows, docRat, facRat] = await Promise.all([
    db.select({ d: doctors, sp: { slug: specialties.slug, name: specialties.name } }).from(doctors).leftJoin(specialties, eq(doctors.specialtyId, specialties.id)).where(eq(doctors.status, 'published')),
    db.select().from(healthcareFacilities).where(eq(healthcareFacilities.status, 'published')),
    db.select().from(doctorFacilities),
    db.select().from(specialties).orderBy(specialties.sortOrder),
    db.select().from(insurers).orderBy(insurers.name),
    db.select({ id: healthcareReviews.targetId, avg: sql<number>`avg(${healthcareReviews.ratingOverall})::float`, n: sql<number>`count(*)::int` }).from(healthcareReviews).where(and(eq(healthcareReviews.targetType, 'doctor'), eq(healthcareReviews.status, 'approved'))).groupBy(healthcareReviews.targetId),
    db.select({ id: healthcareReviews.targetId, avg: sql<number>`avg(${healthcareReviews.ratingOverall})::float`, n: sql<number>`count(*)::int` }).from(healthcareReviews).where(and(eq(healthcareReviews.targetType, 'facility'), eq(healthcareReviews.status, 'approved'))).groupBy(healthcareReviews.targetId),
  ]);
  const dr = new Map(docRat.map((r) => [r.id, r]));
  const fr = new Map(facRat.map((r) => [r.id, r]));
  const facs = new Map<string, Fac>(facRows.map((f) => [f.id, {
    id: f.id, slug: f.slug, type: f.type, name: f.name, area: f.area, address: f.address, latitude: f.latitude, longitude: f.longitude, phone: f.phone, whatsapp: f.whatsapp,
    er: f.emergency24h, services: (f.services ?? []).map((s) => s.toLowerCase()), insurers: f.insurers ?? [], hours: f.hours, verified: !!f.verifiedAt,
    rating: fr.get(f.id)?.avg ?? null, ratingN: fr.get(f.id)?.n ?? 0,
  }]));
  const docs: DoctorRow[] = docRows.map(({ d, sp }) => {
    const fl = links.filter((l) => l.doctorId === d.id && facs.has(l.facilityId)).map((l) => ({ ...(facs.get(l.facilityId) as Fac), schedule: l.schedule }));
    return {
      id: d.id, slug: d.slug, name: d.name, photo: d.photo, gender: d.gender, title: d.title, specialty: sp, sub: d.subSpecialties ?? [], quals: d.qualifications, about: d.about,
      yearsExp: d.yearsExp, languages: d.languages ?? [], video: d.videoConsult, home: d.homeVisit, fee: d.feeFrom, verified: !!d.verifiedAt,
      rating: dr.get(d.id)?.avg ?? null, ratingN: dr.get(d.id)?.n ?? 0, facilities: fl, slots: [], dist: null,
    };
  });
  return { docs, facs: [...facs.values()], links, specRows, insRows };
}

export const getHealthcare = async (p: HcParams) => buildHealthcare(await load(), p, new Date());

export type HcData = Awaited<ReturnType<typeof load>>;

/** Pure: filters, sorts and counts already-loaded rows (unit-tested with fixtures). */
export function buildHealthcare({ docs, facs, links, specRows, insRows }: HcData, p: HcParams, now: Date) {
  for (const d of docs) d.slots = d.facilities.flatMap((f) => upcomingSlots(f.schedule, now, 3)).sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, 3);
  const hasTerm = (hay: (string | null | undefined)[], q: string) => hay.some((h) => lc(h).includes(q));

  // ── facility rows with their doctors
  const docById = new Map(docs.map((d) => [d.id, d]));
  const facilities: FacilityRow[] = facs.map((f) => {
    const ds = links.filter((l) => l.facilityId === f.id).map((l) => docById.get(l.doctorId)).filter((d): d is DoctorRow => !!d);
    const sl = [...new Set(ds.map((d) => d.specialty?.slug).filter((s): s is string => !!s))];
    return { ...f, doctorCount: ds.length, specialtyCount: sl.length, specialtySlugs: sl, doctorNames: ds.map((d) => d.name), dist: nearestKm(p, [f]) };
  });

  const q = p.q?.toLowerCase();
  const area = p.area?.toLowerCase();
  const facOk = (f: Fac) =>
    (!p.insurer || f.insurers.includes(p.insurer)) && (!area || lc(f.area) === area) && (!p.er || f.er) && (!p.open24 || f.er) &&
    (!p.open || isOpenNow(f.hours, f.er, now) === true) && p.services.every((s) => f.services.some((x) => x.includes(s)));

  const docOk = (d: DoctorRow) => {
    if (p.verified && !d.verified) return false;
    if (p.specialty && d.specialty?.slug !== p.specialty) return false;
    if (q && !hasTerm([d.name, d.specialty?.name, d.quals, d.about, ...d.sub, ...d.facilities.flatMap((f) => [f.name, ...f.services])], q)) return false;
    if (p.video && !d.video) return false;
    if (p.home && !d.home) return false;
    if (p.today && !d.slots.some((s) => s.dayOffset === 0)) return false;
    if (p.langs.length && !p.langs.some((l) => d.languages.some((x) => lc(x) === l.toLowerCase()))) return false;
    if (p.female && lc(d.gender) !== 'female') return false;
    if (p.levels.length && !p.levels.includes(d.title)) return false;
    if ((p.feeMin != null || p.feeMax != null) && (d.fee == null || (p.feeMin != null && d.fee < p.feeMin) || (p.feeMax != null && d.fee > p.feeMax))) return false;
    const facFilters = !!(p.insurer || p.area || p.er || p.open24 || p.open || p.services.length);
    return !facFilters || d.facilities.some(facOk);
  };
  const facTypeOk = (f: FacilityRow, type: 'hospital' | 'clinic') => {
    if (f.type !== type) return false;
    if (p.verified && !f.verified) return false;
    if (p.specialty && !f.specialtySlugs.includes(p.specialty)) return false;
    if (q && !hasTerm([f.name, f.area, f.address, ...f.services, ...f.doctorNames], q)) return false;
    return facOk(f);
  };

  const docList = docs.filter(docOk).map((d) => ({ ...d, dist: nearestKm(p, d.facilities) }));
  const hospitals = facilities.filter((f) => facTypeOk(f, 'hospital'));
  const clinics = facilities.filter((f) => facTypeOk(f, 'clinic'));

  const nul = (a: number | null, b: number | null, dir = 1) => (a == null && b == null ? 0 : a == null ? 1 : b == null ? -1 : (a - b) * dir);
  const bestD = (a: DoctorRow, b: DoctorRow) => Number(b.verified) - Number(a.verified) || nul(a.rating, b.rating, -1) || a.name.localeCompare(b.name);
  const sortDocs = (l: typeof docList) => [...l].sort((a, b) => {
    if (p.sort === 'nearest') return nul(a.dist, b.dist) || bestD(a, b);
    if (p.sort === 'rating') return nul(a.rating, b.rating, -1) || bestD(a, b);
    if (p.sort === 'earliest') return nul(a.slots[0]?.at.getTime() ?? null, b.slots[0]?.at.getTime() ?? null) || bestD(a, b);
    if (p.sort === 'fee') return nul(a.fee, b.fee) || bestD(a, b);
    return bestD(a, b);
  });
  const sortFacs = (l: FacilityRow[]) => [...l].sort((a, b) => {
    const best = Number(b.verified) - Number(a.verified) || nul(a.rating, b.rating, -1) || a.name.localeCompare(b.name);
    if (p.sort === 'nearest') return nul(a.dist, b.dist) || best;
    if (p.sort === 'rating') return nul(a.rating, b.rating, -1) || best;
    return best;
  });

  const counts = { doctors: docList.length, hospitals: hospitals.length, clinics: clinics.length };
  const rowsAll = p.tab === 'doctors' ? sortDocs(docList) : sortFacs(p.tab === 'hospitals' ? hospitals : clinics);
  const total = rowsAll.length;
  const start = (p.page - 1) * HC_PAGE_SIZE;

  // which filters have any data behind them (everything else is hidden)
  const langs = [...new Set(docs.flatMap((d) => d.languages.map((l) => l.trim())).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const insSlugs = new Set(facs.flatMap((f) => f.insurers));
  const specsWithDocs = new Set(docs.map((d) => d.specialty?.slug).filter(Boolean));
  const pins = (p.tab === 'doctors'
    ? [...new Map((rowsAll as DoctorRow[]).flatMap((d) => d.facilities).map((f) => [f.id, f])).values()]
    : (rowsAll as FacilityRow[])
  ).filter((f) => f.latitude != null && f.longitude != null).slice(0, 200).map((f) => ({ id: f.id, name: f.name, latitude: f.latitude as number, longitude: f.longitude as number, href: `/healthcare/${f.type}/${f.slug}` }));

  return {
    counts, total, rows: p.view === 'map' ? rowsAll.slice(0, 200) : rowsAll.slice(start, start + HC_PAGE_SIZE), pins,
    anyData: docs.length + facs.length > 0,
    specialties: specRows.filter((s) => specsWithDocs.has(s.slug)),
    insurers: insRows.filter((i) => insSlugs.has(i.slug)),
    areas: [...new Set(facs.map((f) => f.area?.trim()).filter((a): a is string => !!a))].sort((a, b) => a.localeCompare(b)),
    avail: {
      langs,
      levels: LEVELS.filter(([v]) => docs.some((d) => d.title === v)),
      female: docs.some((d) => lc(d.gender) === 'female'),
      video: docs.some((d) => d.video), home: docs.some((d) => d.home),
      today: docs.some((d) => d.slots.some((s) => s.dayOffset === 0)),
      open: facs.some((f) => f.er || hasSchedule(f.hours)),
      er: facs.some((f) => f.er),
      services: SERVICE_FILTERS.filter(([v]) => facs.some((f) => f.services.some((x) => x.includes(v)))),
      fee: docs.some((d) => d.fee != null),
      unverified: docs.some((d) => !d.verified) || facs.some((f) => !f.verified),
      nearest: facs.some((f) => f.latitude != null) },
  };
}

/** Doctors by slug for the compare page (published only, original order kept). */
export async function getDoctorsBySlug(slugs: string[]) {
  const wanted = slugs.slice(0, 3);
  if (!wanted.length) return [];
  const { docs } = await load();
  const now = new Date();
  for (const d of docs) d.slots = d.facilities.flatMap((f) => upcomingSlots(f.schedule, now, 3)).sort((x, y) => x.at.getTime() - y.at.getTime()).slice(0, 3);
  return wanted.map((s) => docs.find((d) => d.slug === s)).filter((d): d is DoctorRow => !!d);
}

export const FACILITY_KINDS = ['hospital', 'clinic', 'pharmacy', 'lab'] as const;

/** One published hospital, clinic, pharmacy or lab, with its published doctors. */
export async function getFacility(type: string, slug: string) {
  const { docs, facs, links } = await load();
  const f = facs.find((x) => x.type === type && x.slug === slug);
  if (!f) return null;
  const ids = new Set(links.filter((l) => l.facilityId === f.id).map((l) => l.doctorId));
  return { ...f, doctors: docs.filter((d) => ids.has(d.id)) };
}
