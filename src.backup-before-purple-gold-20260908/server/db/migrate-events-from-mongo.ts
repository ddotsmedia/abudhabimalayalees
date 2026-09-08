import 'dotenv/config';
import { execFileSync } from 'node:child_process';
import { eq, inArray } from 'drizzle-orm';
import { db } from './index';
import { events, user } from './schema';

// One-off: port the legacy MongoDB `events` collection into the new
// Postgres `events` table (already scaffolded in Phase 0, additive — no
// schema change needed this phase, see BLOCKERS.md Phase 8). Read-only —
// shells out to `docker exec ... mongosh --eval find()`, no writes.
// Idempotent: skips any legacy doc whose slug already exists, safe to
// re-run.
//
// Unlike Phase 5's jobs (genuinely empty) or Phase 6's gallery hotlinks
// (seed placeholders), the legacy `events` collection has 4 real,
// community-relevant docs (Vishu Celebration, GBM, Movie Night, Malayalam
// class) — not empty, so migrated rather than seeded. See BLOCKERS.md.
const MONGO_CONTAINER = 'abudhabi-malayalees-mongodb-1';
const MONGO_DB = 'abudhabi-community';

type LegacyEvent = {
  _id: string;
  title: string;
  description: string;
  shortDescription?: string;
  organizer?: string;
  category?: string;
  eventType?: string;
  startDate: string;
  endDate: string;
  location?: { venue?: string; address?: string; city?: string; country?: string };
  virtualLink?: string;
  capacity?: number;
  images?: string[];
  featuredImage?: string;
  status?: string;
  isFree?: boolean;
  price?: { amount?: number; currency?: string };
  tags?: string[];
  requirements?: string;
  contactInfo?: { email?: string; phone?: string };
  seo?: { metaTitle?: string; metaDescription?: string; slug?: string };
  analytics?: { views?: number };
};

function mongoEval<T>(js: string): T {
  const output = execFileSync('docker', ['exec', MONGO_CONTAINER, 'mongosh', '--quiet', '--eval', js], {
    encoding: 'utf8',
  });
  return JSON.parse(output);
}

function fetchLegacyEvents(): LegacyEvent[] {
  return mongoEval<LegacyEvent[]>(`JSON.stringify(db.getSiblingDB("${MONGO_DB}").events.find().toArray())`);
}

function fetchLegacyUserEmails(legacyUserIds: string[]): Map<string, string> {
  if (legacyUserIds.length === 0) return new Map();
  const idList = legacyUserIds.map((id) => `ObjectId("${id}")`).join(',');
  const rows = mongoEval<{ _id: string; email: string }[]>(
    `JSON.stringify(db.getSiblingDB("${MONGO_DB}").users.find({_id: {$in: [${idList}]}}, {email:1}).toArray())`
  );
  return new Map(rows.map((r) => [r._id, r.email]));
}

const VALID_CATEGORIES = ['cultural', 'religious', 'social', 'educational', 'sports', 'charity', 'other'] as const;
const VALID_STATUSES = ['draft', 'published', 'cancelled', 'completed'] as const;

async function main() {
  const legacyEvents = fetchLegacyEvents();
  console.log(`Fetched ${legacyEvents.length} legacy events from MongoDB (read-only).`);

  const legacyUserIds = [...new Set(legacyEvents.map((e) => e.organizer).filter((v): v is string => !!v))];
  const legacyEmailById = fetchLegacyUserEmails(legacyUserIds);
  const emails = [...new Set(legacyEmailById.values())];
  const newUsers = emails.length
    ? await db.select({ id: user.id, email: user.email }).from(user).where(inArray(user.email, emails))
    : [];
  const newUserIdByEmail = new Map(newUsers.map((u) => [u.email, u.id]));

  let inserted = 0;
  let skipped = 0;

  for (const e of legacyEvents) {
    const slug = e.seo?.slug || e.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');

    const [existing] = await db.select({ id: events.id }).from(events).where(eq(events.slug, slug)).limit(1);
    if (existing) {
      skipped++;
      continue;
    }

    const organizerEmail = e.organizer ? (legacyEmailById.get(e.organizer) ?? null) : null;
    const organizerId = organizerEmail ? newUserIdByEmail.get(organizerEmail) : undefined;
    if (!organizerId) {
      console.warn(`Skipping "${e.title}" — organizer couldn't be resolved to a new-schema user.`);
      skipped++;
      continue;
    }

    await db.insert(events).values({
      organizerId,
      title: e.title,
      slug,
      description: e.description,
      shortDescription: e.shortDescription ?? null,
      category: (VALID_CATEGORIES as readonly string[]).includes(e.category ?? '')
        ? (e.category as (typeof VALID_CATEGORIES)[number])
        : 'other',
      eventType: (e.eventType as 'online' | 'offline' | 'hybrid') ?? 'offline',
      startDate: new Date(e.startDate),
      endDate: new Date(e.endDate),
      venue: e.location?.venue ?? null,
      address: e.location?.address ?? null,
      city: e.location?.city ?? null,
      country: e.location?.country ?? null,
      virtualLink: e.virtualLink ?? null,
      capacity: e.capacity ?? null,
      images: e.images && e.images.length > 0 ? e.images : null,
      featuredImage: e.featuredImage ?? null,
      status: (VALID_STATUSES as readonly string[]).includes(e.status ?? '')
        ? (e.status as (typeof VALID_STATUSES)[number])
        : 'draft',
      isFree: e.isFree ?? true,
      priceAmount: e.price?.amount != null ? String(e.price.amount) : null,
      priceCurrency: e.price?.currency ?? 'AED',
      tags: e.tags && e.tags.length > 0 ? e.tags : null,
      requirements: e.requirements ?? null,
      contactEmail: e.contactInfo?.email ?? null,
      contactPhone: e.contactInfo?.phone ?? null,
      metaTitle: e.seo?.metaTitle ?? null,
      metaDescription: e.seo?.metaDescription ?? null,
      views: e.analytics?.views ?? 0,
    });
    inserted++;
  }

  console.log(`Migration complete: ${inserted} inserted, ${skipped} skipped (already present or unresolved).`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
