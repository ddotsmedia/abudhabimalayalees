import { and, asc, count, desc, eq, ilike, inArray, or, sql, type SQL } from 'drizzle-orm';
import { db } from '@/server/db';
import { businesses, businessCategories, members } from '@/server/db/schema';
import { categoryFilter } from '@/components/v2/directory-data';

// Keywords are matched against category names, business name/description, and member occupation/company.
export const SPECIALTIES: { key: string; label: string; kw: string[] }[] = [
  { key: 'general-physician', label: 'General physician', kw: ['general physician', 'general practi', 'family medicine', 'physician', 'gp '] },
  { key: 'dentist', label: 'Dentist', kw: ['dent', 'orthodont'] },
  { key: 'paediatrics', label: 'Paediatrics', kw: ['paediatric', 'pediatric', 'child'] },
  { key: 'gynaecology', label: 'Gynaecology', kw: ['gynae', 'gynec', 'obstet', 'maternity'] },
  { key: 'orthopaedics', label: 'Orthopaedics', kw: ['orthop', 'bone', 'spine'] },
  { key: 'dermatology', label: 'Dermatology', kw: ['dermat', 'skin'] },
  { key: 'ent', label: 'ENT', kw: ['ent specialist', ' ent ', 'otolaryng', 'ear, nose', 'ear nose'] },
  { key: 'ayurveda', label: 'Ayurveda', kw: ['ayurved'] },
  { key: 'physiotherapy', label: 'Physiotherapy', kw: ['physiotherap', 'physio'] },
  { key: 'other', label: 'Other', kw: [] },
];
const MEMBER_HEALTH = ['doctor', 'dr.', 'dr ', 'physician', 'surgeon', 'dentist', 'paediatric', 'pediatric', 'gynae', 'dermat', 'orthop', 'ayurved', 'physiotherap', 'consultant', 'clinic', 'medical', 'mbbs', 'nurse'];
const esc = (s: string) => s.replace(/[%_\\]/g, '\\$&');
const PER = 24;

export type DoctorParams = { search?: string; area?: string; specialty?: string };
export function parseDoctorParams(sp: Record<string, string | string[] | undefined>): DoctorParams {
  const one = (k: string) => (Array.isArray(sp[k]) ? (sp[k] as string[])[0] : (sp[k] as string | undefined))?.trim() || undefined;
  const s = one('specialty');
  return { search: one('search')?.slice(0, 100), area: one('area')?.slice(0, 120), specialty: SPECIALTIES.some((x) => x.key === s) ? s : undefined };
}

const memberHealth = () => or(...MEMBER_HEALTH.map((k) => ilike(members.occupation, `%${esc(k)}%`)), ilike(members.company, '%clinic%'), ilike(members.company, '%hospital%'))!;
const kwAny = (col: Parameters<typeof ilike>[0], kws: string[]) => or(...kws.map((k) => ilike(col, `%${esc(k)}%`)));

export async function getDoctors(p: DoctorParams) {
  const spec = SPECIALTIES.find((s) => s.key === p.specialty);
  const catRows = await db.select({ id: businessCategories.id, name: businessCategories.name, parentId: businessCategories.parentId }).from(businessCategories);
  const descend = (ids: Set<string>) => { let g = true; while (g) { g = false; for (const c of catRows) if (c.parentId && ids.has(c.parentId) && !ids.has(c.id)) { ids.add(c.id); g = true; } } return ids; };

  const bf: (SQL | undefined)[] = [eq(businesses.status, 'published'), await categoryFilter('healthcare')];
  if (spec) {
    if (spec.kw.length) {
      const catIds = [...descend(new Set(catRows.filter((c) => spec.kw.some((k) => c.name.toLowerCase().includes(k.trim()))).map((c) => c.id)))];
      bf.push(or(kwAny(businesses.name, spec.kw), kwAny(businesses.description, spec.kw), catIds.length ? inArray(businesses.categoryId, catIds) : undefined));
    } else {
      const all = SPECIALTIES.flatMap((s) => s.kw);
      bf.push(sql`not (${or(kwAny(businesses.name, all), kwAny(businesses.description, all))})`);
    }
  }
  if (p.search) { const q = `%${esc(p.search)}%`; bf.push(or(ilike(businesses.name, q), ilike(businesses.description, q), ilike(businesses.area, q))); }
  if (p.area) bf.push(ilike(businesses.area, esc(p.area)));

  const mf: (SQL | undefined)[] = [eq(members.showOnDirectory, true), eq(members.isPubliclyVisible, true), eq(members.profileVisibility, 'public'), eq(members.membershipStatus, 'active'), memberHealth()];
  if (spec?.kw.length) mf.push(or(kwAny(members.occupation, spec.kw), kwAny(members.company, spec.kw), kwAny(members.bio, spec.kw)));
  if (p.search) { const q = `%${esc(p.search)}%`; mf.push(or(ilike(members.name, q), ilike(members.occupation, q), ilike(members.company, q))); }
  if (p.area) mf.push(sql`${members.uaeArea}::text ilike ${esc(p.area)}`);

  const [clinics, [{ n: clinicTotal }], docs, [{ n: docTotal }], areaRows, [{ n: anyListed }]] = await Promise.all([
    db.select({ id: businesses.id, name: businesses.name, category: sql<string>`${businesses.category}::text`, area: businesses.area, phone: businesses.phone, whatsapp: businesses.whatsapp, coverImageUrl: businesses.coverImageUrl, latitude: businesses.latitude, longitude: businesses.longitude, createdAt: businesses.createdAt, verified: sql<boolean>`${businesses.verificationStatus} = 'verified'` })
      .from(businesses).where(and(...bf)).orderBy(desc(businesses.isFeatured), desc(businesses.createdAt)).limit(PER),
    db.select({ n: count() }).from(businesses).where(and(...bf)),
    db.select({ id: members.id, name: members.name, photo: members.photo, occupation: members.occupation, company: members.company, area: sql<string | null>`${members.uaeArea}::text` })
      .from(members).where(and(...mf)).orderBy(asc(members.name)).limit(PER),
    db.select({ n: count() }).from(members).where(and(...mf)),
    db.select({ area: businesses.area, n: count() }).from(businesses).where(and(eq(businesses.status, 'published'), await categoryFilter('healthcare'), sql`${businesses.area} is not null and ${businesses.area} <> ''`)).groupBy(businesses.area).orderBy(desc(count())).limit(12),
    db.select({ n: count() }).from(businesses).where(and(eq(businesses.status, 'published'), await categoryFilter('healthcare'))),
  ]);
  return { clinics, clinicTotal, docs, docTotal, areas: areaRows.map((a) => a.area as string), listedAnywhere: anyListed + docTotal > 0 || clinicTotal + docTotal > 0 };
}
