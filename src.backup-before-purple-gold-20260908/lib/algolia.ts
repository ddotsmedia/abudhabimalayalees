import { and, count, eq, isNull, min, sql } from 'drizzle-orm';
import { db } from '@/server/db';
import { businesses, jobs, members, businessReviews, products, skillEndorsements, memberSkills, skills as skillsTable } from '@/server/db/schema';

// Algolia Search Engine — Algolia is a real, paid, external SaaS
// (requires an Application ID, a Search-only API key, and an Admin API
// key from a real account at algolia.com). None of those exist in this
// environment, and creating that account isn't something achievable
// from inside a coding sandbox — same category as GOOGLE_PLACES_API_KEY
// (Registration Phase 7.2), NEXT_PUBLIC_MAPBOX_TOKEN (Classifieds Phase
// 8.1), GOOGLE_BUSINESS_PROFILE_ENABLED (SEO Phase 4.2),
// NEXT_PUBLIC_HCAPTCHA_SITE_KEY (Registration Phase 8.4), and
// NEXT_PUBLIC_GA_MEASUREMENT_ID (SEO Phase 6.1) before it. This module
// follows the exact same "build the full, real integration, gate it
// behind a real isXConfigured() check, degrade to a true no-op
// everywhere credentials are absent" posture as src/lib/whatsapp.ts's
// own isWhatsAppConfigured()/src/lib/google-business-profile.ts's own
// isGmbEnabled().
//
// ALSO — and this is the more important reconciliation — Algolia is
// NOT this app's default or required search path, even once real
// credentials exist. "Advanced Business Directory Listing Page"
// (2026-07-29, see PROMPTS.md/BLOCKERS.md #232) already fielded a
// brief proposing Elasticsearch and explicitly resolved it to "Postgres
// ILIKE/full-text, no Elasticsearch" — Algolia is the same category of
// hosted-search-service-as-a-dependency. This app's real, mature,
// already-shipped native search
// (search.advancedSearch/jobs.list/members.list, all real ILIKE-backed
// Postgres queries against real tables) remains the required default
// search path everywhere, unconditionally. These indexing functions are
// a genuine *enhancement layer* on top — when real credentials exist,
// they keep 3 Algolia indices in sync with this app's own Postgres
// data for a client-side InstantSearch experience (see
// src/components/search/algolia-instant-search-panel.tsx) and a faster
// getAlgoliaResults-backed autocomplete path (see
// src/components/search/global-search-autocomplete.tsx) — never a
// replacement for, or a requirement of, the native path.
//
// Skipped fields (no real backing data — confirmed via this exact
// project's own very recent sessions, not assumed):
//   - `connection_count` (profiles) — no connections/follow system
//     exists anywhere in this app (Engagement Phase 5's own write-up:
//     "No connections/follow system exists in this app"). Uses
//     `endorsementCount` (real, `skill_endorsements`, Engagement Phase
//     5) instead, per the brief's own alternate field name.
//   - `applications_count` / "Most Applied" sort (jobs) — no in-app job
//     application system exists (/jobs/[id] uses a real external-
//     apply-link pattern only, no in-app apply form/tracking,
//     confirmed by this project's own Playwright E2E session).
//   - `businesses.rating`/`review_count` as literal denormalized
//     columns — no such columns exist. The real source is a live
//     aggregate over `business_reviews` WHERE moderationStatus =
//     'approved' (identical to search.ts's own `reviewAgg` subquery),
//     recomputed at index time below.

export const ALGOLIA_INDICES = {
  businesses: 'abudhabimalayalees_businesses',
  jobs: 'abudhabimalayalees_jobs',
  profiles: 'abudhabimalayalees_profiles',
} as const;

export function isAlgoliaConfigured(): boolean {
  return Boolean(process.env.ALGOLIA_APP_ID && process.env.ALGOLIA_ADMIN_API_KEY);
}

// Lazily constructed, cached across calls in the same server process —
// same "don't stand up a client until something actually needs it"
// posture as google-business-profile.ts. The actual `algoliasearch(...)`
// call (and its types) only get pulled in inside the dynamic import()
// below, which itself only ever runs once real credentials are present.
let clientPromise: Promise<{
  saveObject: (p: { indexName: string; body: Record<string, unknown> }) => Promise<unknown>;
  deleteObject: (p: { indexName: string; objectID: string }) => Promise<unknown>;
  setSettings: (p: { indexName: string; indexSettings: Record<string, unknown> }) => Promise<unknown>;
}> | null = null;

function getClient() {
  if (!isAlgoliaConfigured()) return null;
  if (!clientPromise) {
    clientPromise = import('algoliasearch').then(({ algoliasearch }) =>
      algoliasearch(process.env.ALGOLIA_APP_ID!, process.env.ALGOLIA_ADMIN_API_KEY!)
    );
  }
  return clientPromise;
}

// Every indexing call below is deliberately fire-and-forget-safe: never
// throws, only logs. Indexing is a best-effort enhancement — a real
// business/job/profile save must never fail (or roll back) because
// Algolia is unreachable, misconfigured, or (in this environment,
// always) simply not configured at all.
async function safeSave(indexName: string, body: Record<string, unknown>): Promise<void> {
  const client = getClient();
  if (!client) return;
  try {
    (await client).saveObject({ indexName, body });
  } catch (err) {
    console.error(`[algolia] saveObject failed (${indexName}/${body.objectID})`, err);
  }
}

async function safeDelete(indexName: string, objectID: string): Promise<void> {
  const client = getClient();
  if (!client) return;
  try {
    (await client).deleteObject({ indexName, objectID });
  } catch (err) {
    console.error(`[algolia] deleteObject failed (${indexName}/${objectID})`, err);
  }
}

// Re-fetches the current committed row rather than trusting whatever
// partial shape the calling mutation's own `.returning()` happened to
// project — keeps every call site's hook a one-liner (`void
// indexBusiness(result.id)`) and keeps the aggregate fields (rating,
// endorsement count, etc., none of which live on the base row) correct
// regardless of which mutation triggered the reindex. Called only after
// the triggering mutation's own insert/update has already committed
// (none of this app's real business/job/profile mutations wrap these
// calls in an outer `.transaction()`, confirmed before wiring these in)
// so the singleton `db` pool import here always sees fresh data, not a
// stale snapshot.
export async function indexBusiness(businessId: string): Promise<void> {
  if (!isAlgoliaConfigured()) return;
  const [row] = await db.select().from(businesses).where(eq(businesses.id, businessId)).limit(1);
  if (!row) return;

  // Only a real, publicly-visible business belongs in a search index
  // that a public Algolia Search-only API key can query — same
  // published-only gate `search.advancedSearch`'s own `where` already
  // applies. A business that's since gone back to 'draft' (or been
  // suspended) gets pulled from the index instead of left stale.
  if (row.status !== 'published') {
    await safeDelete(ALGOLIA_INDICES.businesses, businessId);
    return;
  }

  const [reviewStats] = await db
    .select({ avgRating: sql<number | null>`avg(${businessReviews.rating})`, reviewCount: count() })
    .from(businessReviews)
    .where(and(eq(businessReviews.businessId, businessId), eq(businessReviews.moderationStatus, 'approved')));

  const [priceStats] = await db
    .select({ minPrice: min(products.unitPrice) })
    .from(products)
    .where(and(eq(products.businessId, businessId), eq(products.isActive, true)));

  await safeSave(ALGOLIA_INDICES.businesses, {
    objectID: row.id,
    name: row.name,
    description: row.description,
    category: row.category,
    emirate: row.emirate,
    area: row.area,
    supplierTypes: row.supplierTypes ?? [],
    amenities: row.amenities ?? [],
    verificationLevel: row.verificationLevel,
    isFeatured: row.isFeatured,
    logoUrl: row.logoUrl,
    avgRating: reviewStats?.avgRating ? Number(reviewStats.avgRating) : null,
    reviewCount: reviewStats?.reviewCount ?? 0,
    minPrice: priceStats?.minPrice ? Number(priceStats.minPrice) : null,
    views: row.views,
    trendingScore: row.trendingScore,
    createdAtTimestamp: Math.floor(row.createdAt.getTime() / 1000),
  });
}

export async function deleteBusinessFromIndex(businessId: string): Promise<void> {
  await safeDelete(ALGOLIA_INDICES.businesses, businessId);
}

export async function indexJob(jobId: string): Promise<void> {
  if (!isAlgoliaConfigured()) return;
  const [row] = await db.select().from(jobs).where(eq(jobs.id, jobId)).limit(1);
  if (!row) return;

  const notExpired = !row.expiresAt || row.expiresAt.getTime() >= Date.now();
  if (row.status !== 'published' || !notExpired) {
    await safeDelete(ALGOLIA_INDICES.jobs, jobId);
    return;
  }

  await safeSave(ALGOLIA_INDICES.jobs, {
    objectID: row.id,
    title: row.title,
    company: row.company,
    description: row.description,
    area: row.area,
    industry: row.industry,
    skills: row.skills ?? [],
    employmentType: row.employmentType,
    remoteType: row.remoteType,
    experienceLevel: row.experienceLevel,
    salaryMin: row.salaryMin,
    salaryMax: row.salaryMax,
    salaryCurrency: row.salaryCurrency,
    salaryVisible: row.salaryVisible,
    views: row.views,
    createdAtTimestamp: Math.floor(row.createdAt.getTime() / 1000),
  });
}

export async function deleteJobFromIndex(jobId: string): Promise<void> {
  await safeDelete(ALGOLIA_INDICES.jobs, jobId);
}

export async function indexMember(memberId: string): Promise<void> {
  if (!isAlgoliaConfigured()) return;
  const [row] = await db.select().from(members).where(eq(members.id, memberId)).limit(1);
  if (!row) return;

  // A public Algolia Search-only API key can query this index from any
  // browser — only a fully public profile belongs in it. This is
  // deliberately stricter than `members.list`'s own gate (which also
  // shows 'members_only'/'private' rows to a signed-in/owning viewer):
  // Algolia has no concept of "this specific visitor," so anything less
  // than fully public here would leak a restricted profile to every
  // visitor, not just an authenticated one.
  if (!row.showOnDirectory || !row.isPubliclyVisible || row.profileVisibility !== 'public') {
    await safeDelete(ALGOLIA_INDICES.profiles, memberId);
    return;
  }

  const [endorsementStats] = await db
    .select({ total: count() })
    .from(skillEndorsements)
    .where(and(eq(skillEndorsements.endorsedMemberId, memberId), isNull(skillEndorsements.deletedAt)));

  const skillRows = await db
    .select({ name: skillsTable.name })
    .from(memberSkills)
    .innerJoin(skillsTable, eq(memberSkills.skillId, skillsTable.id))
    .where(eq(memberSkills.memberId, memberId));

  await safeSave(ALGOLIA_INDICES.profiles, {
    objectID: row.id,
    name: row.name,
    occupation: row.occupation,
    company: row.company,
    photo: row.photo,
    uaeArea: row.uaeArea,
    careerLevel: row.careerLevel,
    skills: skillRows.map((s) => s.name),
    endorsementCount: endorsementStats?.total ?? 0,
    profileCompletenessScore: row.profileCompletenessScore,
    isFeatured: row.isFeatured,
    isVerified: row.isVerified,
    createdAtTimestamp: Math.floor(row.createdAt.getTime() / 1000),
  });
}

export async function deleteMemberFromIndex(memberId: string): Promise<void> {
  await safeDelete(ALGOLIA_INDICES.profiles, memberId);
}

// Real facet/sort configuration for the 3 indices — never invoked
// automatically anywhere (no code path in this app calls it), since
// applying index settings against an index that doesn't exist yet on a
// real Algolia account isn't something this environment can verify.
// Documented and left ready to run by hand (`tsx -e` or a one-off
// script) the first time real credentials + indices exist — see
// BLOCKERS.md #248.
export async function applyAlgoliaIndexSettings(): Promise<void> {
  const client = getClient();
  if (!client) return;
  const resolved = await client;
  await Promise.all([
    resolved.setSettings({
      indexName: ALGOLIA_INDICES.businesses,
      indexSettings: {
        searchableAttributes: ['name', 'description', 'category', 'area'],
        attributesForFaceting: ['category', 'emirate', 'searchable(area)', 'supplierTypes', 'amenities', 'verificationLevel'],
        customRanking: ['desc(isFeatured)', 'desc(avgRating)', 'desc(reviewCount)', 'desc(trendingScore)'],
      },
    }),
    resolved.setSettings({
      indexName: ALGOLIA_INDICES.jobs,
      indexSettings: {
        searchableAttributes: ['title', 'company', 'description', 'skills'],
        attributesForFaceting: ['industry', 'searchable(area)', 'employmentType', 'remoteType', 'experienceLevel'],
        customRanking: ['desc(createdAtTimestamp)'],
      },
    }),
    resolved.setSettings({
      indexName: ALGOLIA_INDICES.profiles,
      indexSettings: {
        searchableAttributes: ['name', 'occupation', 'company', 'skills'],
        attributesForFaceting: ['searchable(uaeArea)', 'careerLevel', 'skills'],
        customRanking: ['desc(isFeatured)', 'desc(endorsementCount)', 'desc(profileCompletenessScore)'],
      },
    }),
  ]);
}
