import { describe, it, expect, vi } from 'vitest';

vi.mock('@/server/db', () => ({ db: {} }));
import { buildHealthcare, parseHcParams, type HcData } from '@/components/v2/healthcare-data';

const NOW = new Date('2026-12-07T06:00:00Z'); // Monday 10:00 Dubai
const P = (q: Record<string, string | string[]> = {}) => parseHcParams(q);
const fac = (o: Record<string, unknown>) => ({ id: 'f', slug: 'f', type: 'hospital', name: 'F', area: 'Khalifa City', address: null, latitude: 24.4, longitude: 54.5, phone: '+97120000000', whatsapp: null, er: false, services: [] as string[], insurers: [] as string[], hours: null, verified: true, rating: null, ratingN: 0, ...o });
const doc = (o: Record<string, unknown>) => ({ id: 'd', slug: 'd', name: 'D', photo: null, gender: null, title: 'gp', specialty: { slug: 'dentist', name: 'Dentist' }, sub: [], quals: null, about: null, yearsExp: null, languages: [] as string[], video: false, home: false, fee: null, verified: true, rating: null, ratingN: 0, facilities: [], slots: [], dist: null, ...o });
const sched = { mon: [{ from: '09:00', to: '13:00' }] };

function data(): HcData {
  const f1 = fac({ id: 'f1', slug: 'city-hospital', name: 'City Hospital', er: true, insurers: ['thiqa'], services: ['pharmacy'] });
  const f2 = fac({ id: 'f2', slug: 'musaffah-clinic', type: 'clinic', name: 'Musaffah Clinic', area: 'Musaffah', insurers: ['daman'], verified: false, latitude: 24.35, longitude: 54.5 });
  const a = doc({ id: 'a', slug: 'dr-a', name: 'Aisha', gender: 'female', languages: ['English', 'Malayalam'], fee: 200, video: true, rating: 4.5, ratingN: 3, facilities: [{ ...f1, schedule: sched }] });
  const b = doc({ id: 'b', slug: 'dr-b', name: 'Ravi', title: 'consultant', specialty: { slug: 'cardiology', name: 'Cardiology' }, languages: ['English'], fee: 400, facilities: [{ ...f2, schedule: null }], verified: false });
  return {
    docs: [a, b] as never, facs: [f1, f2] as never,
    links: [{ doctorId: 'a', facilityId: 'f1', schedule: sched }, { doctorId: 'b', facilityId: 'f2', schedule: null }] as never,
    specRows: [{ id: 's1', slug: 'dentist', name: 'Dentist', icon: 'tooth', sortOrder: 2 }, { id: 's2', slug: 'cardiology', name: 'Cardiology', icon: 'heart-pulse', sortOrder: 4 }, { id: 's3', slug: 'ent', name: 'ENT', icon: 'ear', sortOrder: 10 }] as never,
    insRows: [{ id: 'i1', slug: 'thiqa', name: 'Thiqa' }, { id: 'i2', slug: 'daman', name: 'Daman' }, { id: 'i3', slug: 'unused', name: 'Unused' }] as never,
  };
}

describe('healthcare directory data', () => {
  it('empty tables → zero counts, no filters, no tiles', () => {
    const r = buildHealthcare({ docs: [], facs: [], links: [], specRows: [], insRows: [] }, P(), NOW);
    expect(r.anyData).toBe(false);
    expect(r.counts).toEqual({ doctors: 0, hospitals: 0, clinics: 0 });
    expect(r.specialties).toEqual([]);
    expect(r.insurers).toEqual([]);
    expect(r.avail.langs).toEqual([]);
    expect(r.avail.services).toEqual([]);
    expect(r.avail.fee).toBe(false);
  });
  it('defaults to DOH-verified only and f=1 without the box turns it off', () => {
    expect(buildHealthcare(data(), P(), NOW).counts).toEqual({ doctors: 1, hospitals: 1, clinics: 0 });
    expect(buildHealthcare(data(), P({ f: '1' }), NOW).counts).toEqual({ doctors: 2, hospitals: 1, clinics: 1 });
  });
  it('hides filters and tiles that have no data behind them', () => {
    const r = buildHealthcare(data(), P(), NOW);
    expect(r.specialties.map((s) => s.slug)).toEqual(['dentist', 'cardiology']); // ENT has no doctors
    expect(r.insurers.map((i) => i.slug)).toEqual(['thiqa', 'daman']);
    expect(r.avail.langs).toEqual(['English', 'Malayalam']); // Malayalam only because a doctor lists it, never pre-checked
    expect(r.avail.services.map(([v]) => v)).toEqual(['pharmacy']);
    expect(r.avail.female).toBe(true);
  });
  it('filters by insurer, area, language, level, fee, video, today and search', () => {
    const all = { f: '1' };
    expect(buildHealthcare(data(), P({ ...all, insurer: 'daman' }), NOW).rows.map((x) => (x as { slug: string }).slug)).toEqual(['dr-b']);
    expect(buildHealthcare(data(), P({ ...all, area: 'khalifa city' }), NOW).counts.doctors).toBe(1);
    expect(buildHealthcare(data(), P({ ...all, lang: 'Malayalam' }), NOW).counts.doctors).toBe(1);
    expect(buildHealthcare(data(), P({ ...all, level: 'consultant' }), NOW).counts.doctors).toBe(1);
    expect(buildHealthcare(data(), P({ ...all, feeMin: '300' }), NOW).counts.doctors).toBe(1);
    expect(buildHealthcare(data(), P({ ...all, video: '1' }), NOW).counts.doctors).toBe(1);
    expect(buildHealthcare(data(), P({ ...all, today: '1' }), NOW).counts.doctors).toBe(1); // only Dr A has a schedule
    expect(buildHealthcare(data(), P({ ...all, q: 'cardio' }), NOW).counts.doctors).toBe(1);
    expect(buildHealthcare(data(), P({ ...all, q: 'city hospital' }), NOW).counts.doctors).toBe(1); // facility name matches its doctors
    expect(buildHealthcare(data(), P({ ...all, q: 'zzz' }), NOW).total).toBe(0);
  });
  it('slots come only from a schedule', () => {
    const r = buildHealthcare(data(), P({ f: '1' }), NOW);
    const [a, b] = r.rows as { slug: string; slots: { label: string }[] }[];
    const byslug = Object.fromEntries([a, b].map((x) => [x.slug, x.slots.map((s) => s.label)]));
    expect(byslug['dr-a']).toEqual(['Today 10:30', 'Today 11:00', 'Today 11:30']);
    expect(byslug['dr-b']).toEqual([]);
  });
  it('sorts by fee and earliest availability (no schedule last)', () => {
    const fee = buildHealthcare(data(), P({ f: '1', sort: 'fee' }), NOW).rows.map((x) => (x as { slug: string }).slug);
    expect(fee).toEqual(['dr-a', 'dr-b']);
    const early = buildHealthcare(data(), P({ f: '1', sort: 'earliest' }), NOW).rows.map((x) => (x as { slug: string }).slug);
    expect(early).toEqual(['dr-a', 'dr-b']);
  });
  it('nearest needs coordinates and orders by distance', () => {
    const r = buildHealthcare(data(), P({ f: '1', tab: 'clinics', sort: 'nearest', lat: '24.35', lng: '54.5' }), NOW);
    expect((r.rows[0] as { dist: number }).dist).toBeLessThan(1);
  });
  it('facility tabs filter on emergency/services and carry doctor counts + map pins', () => {
    const r = buildHealthcare(data(), P({ tab: 'hospitals', er: '1', svc: 'pharmacy' }), NOW);
    expect(r.total).toBe(1);
    expect((r.rows[0] as { doctorCount: number }).doctorCount).toBe(1);
    expect(r.pins[0].href).toBe('/healthcare/hospital/city-hospital');
  });
  it('parseHcParams sanitises junk', () => {
    const p = P({ tab: 'x', sort: 'drop table', page: '-3', level: ['evil', 'gp'], feeMin: 'abc' });
    expect(p).toMatchObject({ tab: 'doctors', sort: 'best', page: 1, levels: ['gp'], feeMin: undefined, view: 'list' });
  });
});
