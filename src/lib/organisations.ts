import { and, asc, eq, gte } from 'drizzle-orm';
import { db } from '@/server/db';
import { events, organisations } from '@/server/db/schema';

// The public view of approved organisations. The contact person never leaves the admin panel.
const PUBLIC = {
  id: organisations.id, slug: organisations.slug, name: organisations.name, kind: organisations.kind, area: organisations.area, about: organisations.about,
  phone: organisations.phone, email: organisations.email, website: organisations.website, showContact: organisations.showContact, updatedAt: organisations.updatedAt,
};
const strip = <T extends { showContact: boolean; phone: string; email: string | null }>({ showContact, ...o }: T) => ({ ...o, phone: showContact ? o.phone : null, email: showContact ? o.email : null });

export async function publicOrganisations() {
  return (await db.select(PUBLIC).from(organisations).where(eq(organisations.status, 'approved')).orderBy(asc(organisations.name)).limit(200)).map(strip);
}

export async function publicOrganisation(slug: string) {
  const [row] = await db.select(PUBLIC).from(organisations).where(and(eq(organisations.slug, slug), eq(organisations.status, 'approved'))).limit(1);
  if (!row) return null;
  const next = await db
    .select({ id: events.id, title: events.title, startDate: events.startDate, venue: events.venue })
    .from(events)
    .where(and(eq(events.organisationId, row.id), eq(events.status, 'published'), gte(events.endDate, new Date())))
    .orderBy(events.startDate)
    .limit(20);
  return { ...strip(row), events: next };
}
