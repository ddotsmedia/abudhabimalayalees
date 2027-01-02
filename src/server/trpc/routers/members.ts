import { HOME_MAX, formatHome } from '@/lib/home';
import { stripTags } from '@/lib/strip-tags';
import { assertMyUpload } from '@/lib/upload-owner';
import { MOBILE_TAKEN, mobileInUse } from '@/server/mobile-in-use';
import { registerGroupMember } from '@/server/group-membership';
import { getGroupInvite } from '@/server/group-invite';
import { randomUUID, randomBytes } from 'node:crypto';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, asc, count, desc, eq, exists, gte, ilike, inArray, not, or, sql } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure, ownMemberProcedure, protectedProcedure, adminProcedure } from '@/server/trpc/trpc';
import type { db as Db } from '@/server/db';
import { members, skills, memberSkills, services, serviceAvailability, serviceBookings, businesses, jobs, events, user, memberViewLog, profileEmbeddings, recommendations, personalityProfiles, socialLinks, savedSearches, careerSuggestions, profileImports, referenceRequests, profileTrustScores, careerTimeline, profileViews, skillEndorsements, achievementMilestones } from '@/server/db/schema';
import { userComplianceStatus } from '@/server/db/schema';
import { normalizeUaeMobile, MOBILE_ERROR } from '@/lib/uae-phone';
import { escapeCsvCell } from '@/lib/csv';
import { SLOT_MINUTES, timeToMinutes, minutesToTime, dayOfWeekFromDateString } from '@/lib/service-scheduling';
import { sendEmail, isEmailConfigured } from '@/lib/email';
import { sendMessage as sendWhatsApp, isWhatsAppConfigured } from '@/lib/whatsapp';
import { scheduleBookingReminders } from '@/server/jobs/booking-reminders';
import { buildGoogleCalendarUrl, buildIcsContent } from '@/lib/calendar-links';
import { UAE_AREA_VALUES, KERALA_DISTRICT_VALUES, membershipTypeEnum, membershipStatusEnum, PROFILE_VISIBILITY_VALUES, CAREER_LEVEL_VALUES, SKILL_PROFICIENCY_VALUES, RECOMMENDATION_TYPE_VALUES, WORK_STYLE_VALUES, PROFESSIONAL_ROLE_VALUES, FREELANCE_SERVICE_TYPE_VALUES, RELOCATION_PREFERENCE_VALUES, NOTICE_PERIOD_VALUES, JOB_TYPE_VALUES } from '@/server/db/schema/enums';
import { JOB_CATEGORY_VALUES, WORK_ARRANGEMENT_VALUES } from '@/lib/job-categories';
import { uploadBuffer, deleteStoredFile } from '@/lib/storage';
import { publicMemberWhere } from '@/lib/member-privacy';
import { getRelationship, canView, effectiveFieldTier, type VisibilityField } from '@/lib/profile-visibility';
import { computeCompletenessScore } from '@/lib/profile-completeness';
import { BIO_MIN_LENGTH, MIN_SKILLS, MIN_SOCIAL_LINKS } from '@/lib/profile-strength';
import { slugify } from '@/lib/slugify';
import { isValidHandleFormat, isReservedHandle, suggestHandleBase, suggestHandleFallback } from '@/lib/handle';
import { resolveRichTextFields } from '@/lib/sanitize-html';
import { checkRateLimit, checkConfigurableRateLimit, formatRetryAfter } from '@/lib/rate-limit';
import { computeAndPersistEngagementMetrics } from '@/lib/engagement-metrics';
import { awardBadgesForUser } from '@/lib/badges/award-engine';
import { recomputeAllProfileEmbeddings } from '@/lib/profile-embeddings/recompute';
import { cosineSimilarity } from '@/lib/profile-embeddings/tfidf';
import { generateRecommendationsForMember } from '@/lib/recommendations/generate';
import { generateFeedForMember } from '@/lib/feed/generate';
import { indexMember, deleteMemberFromIndex } from '@/lib/algolia';
import { logSearchAnalytics } from '@/lib/search-analytics';
import { generateCareerSuggestions as generateCareerSuggestionsFromAi, isAiConfigured as isCareerAiConfigured } from '@/lib/ai/career-path';
import { generateLinkedInImportSuggestions, isAiConfigured as isImportAiConfigured } from '@/lib/ai/linkedin-import';
import { recomputeTrustScore, tierForScore } from '@/lib/trust-score';
import { sendNotification } from '@/lib/notifications';
import { checkFirstEndorsementAchievement, checkProfileCompleteAchievement } from '@/lib/achievements';

// Registration Phase 8.4 task 1 — "profile.addPhotos (10 per day per
// user)" doesn't literally exist anywhere in this router (checked via a
// full-router grep before writing this); photo upload for a member's own
// profile happens inside `updateOwnProfile` and `updateCompleteProfile`
// instead, each accepting one optional `photo` field alongside several
// unrelated ones. Rate-limiting either *entire* procedure at 10/day would
// wrongly block a member editing their bio 11 times in a day — the real
// intent (bot/abuse prevention on photo uploads specifically) only
// applies when `input.photo` is actually present, so both procedures
// call this shared, per-user-keyed check right before doing any upload
// work, and it's a no-op whenever a save has no photo attached. See
// BLOCKERS.md.
const PHOTO_UPLOAD_DAILY_LIMIT = 10;
async function checkPhotoUploadRateLimit(userId: string) {
  const { allowed, retryAfterSeconds } = await checkConfigurableRateLimit('photo_upload', `photo-upload:${userId}`, PHOTO_UPLOAD_DAILY_LIMIT, 24 * 60 * 60);
  if (!allowed) {
    throw new TRPCError({
      code: 'TOO_MANY_REQUESTS',
      message: `Too many photo uploads today. Try again in ${formatRetryAfter(retryAfterSeconds)}.`,
    });
  }
}

// Postgres unique_violation — backstops the pre-check in claimHandle
// against a race between two concurrent claims of the same handle. Same
// SQLSTATE constant as llh-registrations.ts's own UNIQUE_VIOLATION, but
// read via getPgErrorCode below, not a plain `'code' in err` check —
// drizzle-orm (postgres-js driver) wraps every query failure in its own
// DrizzleQueryError, whose message is "Failed query: ...", and that
// wrapper does NOT copy the driver's `code` onto itself; the real
// SQLSTATE only exists on `.cause.code`. Confirmed live during this
// phase's own verification: `'code' in err` was false and a real
// duplicate-handle claim leaked as a raw 500 with the full SQL in the
// message before this fix. See BLOCKERS.md — llh-registrations.ts's own
// `UNIQUE_VIOLATION` check likely has the same latent gap, just never
// exercised (its rate-limited pre-check probably always catches
// duplicates before the insert runs); flagged there, not silently
// changed, since fixing unrelated already-shipped code wasn't asked for.
const UNIQUE_VIOLATION = '23505';
function getPgErrorCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  if ('code' in err && typeof err.code === 'string') return err.code;
  if ('cause' in err && err.cause && typeof err.cause === 'object' && 'code' in err.cause && typeof err.cause.code === 'string') {
    return err.cause.code;
  }
  return undefined;
}

// Business Directory Phase 2.3 task 1's "booking_confirmation_number
// unique" — a short, human-readable code a member could plausibly read
// out to a business over the phone, not the booking's own uuid.
// Collision odds are astronomically low (36^8 combinations), but the
// insert is still retried on a real unique-violation rather than
// trusting that alone — same "don't just hope, handle the race" posture
// as `claimHandle`.
const CONFIRMATION_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function generateConfirmationNumber(): string {
  let code = '';
  for (let i = 0; i < 8; i++) code += CONFIRMATION_CHARS[Math.floor(Math.random() * CONFIRMATION_CHARS.length)];
  return `ADM-${code}`;
}

// Registration Phase 2.2 — ranks proficiency for the "sorted by
// proficiency" requirement (task 5) and shared by getProfileSkills'
// ORDER BY-in-JS. Unset (null) proficiency sorts last, after 'beginner'.
const PROFICIENCY_RANK: Record<string, number> = { expert: 3, intermediate: 2, beginner: 1 };
function proficiencyRank(level: string | null): number {
  return level ? (PROFICIENCY_RANK[level] ?? 0) : 0;
}

async function countMemberSkills(db: typeof Db, memberId: string): Promise<number> {
  const [row] = await db.select({ total: count() }).from(memberSkills).where(eq(memberSkills.memberId, memberId));
  return row?.total ?? 0;
}

const PAGE_SIZE = 12;
const ADMIN_PAGE_SIZE = 30;
const RECOMMENDATIONS_PAGE_SIZE = 20;
// Hyper-Personalization Phase 3.2 — task 3's own literal "20 per page,"
// a different page size from the plain /directory browse's PAGE_SIZE
// above (12) since this is a dedicated, denser search results grid.
const SEARCH_PAGE_SIZE = 20;
const MAX_SAVED_SEARCHES_PER_USER = 20;
// Distinguishes this router's own rows in the shared `saved_searches`
// table (Classifieds Phase 8) from that feature's and Business
// Directory Phase 10.3's own scoped rows — see that table's own
// `scope` column comment.
const SAVED_SEARCH_SCOPE = 'member_search';

// Hyper-Personalization Phase 3.2 task 1's own literal filter list.
// Split into filters-only (what saveSearch persists) + input (adds
// `page`), same shape as search.ts's own advancedSearchFiltersSchema/
// advancedSearchInputSchema split.
const memberSearchFiltersSchema = z.object({
  skills: z.array(z.string().trim().min(1).max(100)).max(10).optional(),
  occupation: z.string().trim().max(100).optional(),
  company: z.string().trim().max(100).optional(),
  uaeAreas: z.array(z.enum(UAE_AREA_VALUES)).max(UAE_AREA_VALUES.length).optional(),
  keralaDistricts: z.array(z.string().trim().min(1).max(50)).max(KERALA_DISTRICT_VALUES.length).optional(),
  careerLevel: z.enum(CAREER_LEVEL_VALUES).optional(),
  personalityWorkStyle: z.enum(WORK_STYLE_VALUES).optional(),
  membershipType: z.enum(membershipTypeEnum.enumValues).optional(),
  hasBusiness: z.boolean().optional(),
  minProfileStrength: z.number().int().min(0).max(100).optional(),
  sortBy: z.enum(['relevance', 'newest', 'name', 'profile_strength']).default('relevance'),
});
const memberAdvancedSearchInputSchema = memberSearchFiltersSchema.extend({
  page: z.number().int().min(1).default(1),
});
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
};

// Registration Phase 1.5 — two layered gates, applied in order:
//  1. Profile-level: does this viewer's relationship clear the row's
//     overall `profileVisibility`? If not, every sensitive field is
//     nulled out and `restricted`/`restrictedReason` tell the page to
//     show a "this profile is private/members-only" message instead
//     (never a 404 — the row itself may still be perfectly public at
//     the showOnDirectory/isPubliclyVisible level, task 4's own ask).
//  2. Field-level: for viewers who pass gate 1, `visibilityRules`
//     (falling back to Phase 3 task 5's original contact-field default)
//     independently masks phone/email/whatsapp/location — this is the
//     same `contactInfoVisible` behavior as before this phase, just
//     generalized to a real per-field rule instead of one hardcoded
//     "signed in or not" check. See BLOCKERS.md.
function applyVisibility(row: typeof members.$inferSelect, viewerUserId: string | null) {
  const relationship = getRelationship(viewerUserId, row.userId);

  if (!canView(row.profileVisibility, relationship)) {
    return {
      ...row,
      bio: null,
      uaeArea: null,
      keralaDistrict: null,
      joinedYear: null,
      socialLinks: null,
      phone: null,
      email: null,
      whatsapp: null,
      // Profile Enhancement Phase 2.1 — a video intro is personal content
      // same as bio; without this it would have leaked through the
      // restricted branch's `...row` spread untouched (the only fields
      // this branch nulls are the ones explicitly listed here).
      videoIntroUrl: null,
      videoIntroThumbnailUrl: null,
      videoIntroDurationSeconds: null,
      contactInfoVisible: false as const,
      restricted: true as const,
      restrictedReason: row.profileVisibility,
    };
  }

  const fieldVisible = (field: VisibilityField) => canView(effectiveFieldTier(row.visibilityRules, field), relationship);
  const locationVisible = fieldVisible('location');

  return {
    ...row,
    phone: fieldVisible('phone') ? row.phone : null,
    email: fieldVisible('email') ? row.email : null,
    whatsapp: fieldVisible('whatsapp') ? row.whatsapp : null,
    uaeArea: locationVisible ? row.uaeArea : null,
    keralaDistrict: locationVisible ? row.keralaDistrict : null,
    contactInfoVisible: fieldVisible('phone') || fieldVisible('email') || fieldVisible('whatsapp'),
    restricted: false as const,
    restrictedReason: null,
  };
}

export const membersRouter = createTRPCRouter({
  list: publicProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        search: z.string().trim().max(100).optional(),
        area: z.enum(UAE_AREA_VALUES).optional(),
        // Registration Phase 7.4 — makes the "trending skills" tags on
        // /directory genuinely clickable filters (task 3's own wording),
        // not just decoration; matches a skill by slug via `member_skills`.
        skill: z.string().trim().max(100).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const conditions = [publicMemberWhere];
      if (input.area) conditions.push(eq(members.uaeArea, input.area));
      if (input.search) {
        const term = `%${input.search}%`;
        conditions.push(or(ilike(members.name, term), ilike(members.occupation, term))!);
      }
      if (input.skill) {
        const skillMemberRows = await ctx.db
          .select({ memberId: memberSkills.memberId })
          .from(memberSkills)
          .innerJoin(skills, eq(memberSkills.skillId, skills.id))
          .where(eq(skills.slug, input.skill));
        const skillMemberIds = skillMemberRows.map((r) => r.memberId);
        // An unmatched slug means zero results, not "ignore the filter" —
        // spelled out explicitly rather than relying on how `inArray`
        // happens to render an empty array (not guaranteed valid SQL
        // across every drizzle/driver combination).
        conditions.push(skillMemberIds.length > 0 ? inArray(members.id, skillMemberIds) : sql`false`);
      }
      const where = and(...conditions);

      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select({
            id: members.id,
            name: members.name,
            photo: members.photo,
            photoAltText: members.photoAltText,
            careerLevel: members.careerLevel,
            uaeArea: members.uaeArea,
            occupation: members.occupation,
            isFeatured: members.isFeatured,
            userId: members.userId,
            visibilityRules: members.visibilityRules,
          })
          .from(members)
          .where(where)
          .orderBy(desc(members.isFeatured), asc(members.name))
          .limit(PAGE_SIZE)
          .offset((input.page - 1) * PAGE_SIZE),
        ctx.db.select({ total: count() }).from(members).where(where),
      ]);

      // Field-level masking still applies within the list (e.g. a public
      // profile that's set location to members-only/private) — same
      // helper as getById, just for the one field the card actually
      // renders. userId/visibilityRules are computed with, not returned.
      const items = rows.map((row) => {
        const relationship = getRelationship(ctx.userId, row.userId);
        const locationVisible = canView(effectiveFieldTier(row.visibilityRules, 'location'), relationship);
        return {
          id: row.id,
          name: row.name,
          photo: row.photo,
          photoAltText: row.photoAltText,
          careerLevel: row.careerLevel,
          occupation: row.occupation,
          isFeatured: row.isFeatured,
          uaeArea: locationVisible ? row.uaeArea : null,
        };
      });

      const total = totalRows[0]?.total ?? 0;
      // Algolia Search Engine (BLOCKERS.md #248) — logs every real
      // free-text search through this app's own native members.list
      // path (not every bare area/skill-filter browse) into the new
      // search_analytics_log table, including zero-result ones.
      if (input.search) {
        void logSearchAnalytics(ctx.db, 'member', input.search, total);
      }
      return {
        items,
        page: input.page,
        pageSize: PAGE_SIZE,
        total,
        totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
      };
    }),

  // Hyper-Personalization Phase 3.2 -- a genuinely new, dedicated
  // multi-filter search distinct from `list` above (single free-text +
  // single area/skill), reusing `list`'s own directory-visibility gate
  // and location field-masking so this surface can't leak anything the
  // plain browse wouldn't. `memberSearchFiltersSchema` is also the exact
  // shape persisted by saveSearch below.
  advancedSearch: publicProcedure.input(memberAdvancedSearchInputSchema).query(async ({ ctx, input }) => {
    // Batched aggregate subqueries (same shape as search.ts's own
    // reviewAgg/productAgg) feeding the profile-strength SQL expression
    // below -- avoids a per-row correlated subquery and lets the same
    // expression be reused in WHERE/ORDER BY/SELECT.
    const skillCountAgg = ctx.db
      .select({ memberId: memberSkills.memberId, total: count().as('skill_total') })
      .from(memberSkills)
      .groupBy(memberSkills.memberId)
      .as('search_skill_count_agg');
    const socialCountAgg = ctx.db
      .select({ memberId: socialLinks.memberId, total: count().as('social_total') })
      .from(socialLinks)
      .groupBy(socialLinks.memberId)
      .as('search_social_count_agg');

    // Mirrors src/lib/profile-strength.ts's computeProfileStrengthBreakdown
    // exactly (same STRENGTH_WEIGHTS/BIO_MIN_LENGTH/MIN_SKILLS/
    // MIN_SOCIAL_LINKS constants) -- the "profile strength" this task's
    // `min_profile_strength` filter and search-card bar refer to, not
    // the separate, differently-weighted `profileCompletenessScore`
    // column (see BLOCKERS.md for why the two aren't the same thing).
    const profileStrengthSql = sql<number>`(
      (case when ${members.photo} is not null then 20 else 0 end) +
      (case when length(coalesce(${members.bio}, '')) > ${BIO_MIN_LENGTH} then 20 else 0 end) +
      (case when coalesce(${skillCountAgg.total}, 0) >= ${MIN_SKILLS} then 15 else 0 end) +
      (case when coalesce(trim(${members.education}), '') <> '' then 15 else 0 end) +
      (case when coalesce(trim(${members.experience}), '') <> '' then 15 else 0 end) +
      (case when coalesce(${socialCountAgg.total}, 0) >= ${MIN_SOCIAL_LINKS} then 15 else 0 end)
    )`;

    const conditions = [publicMemberWhere];

    if (input.occupation) conditions.push(ilike(members.occupation, `%${input.occupation}%`));
    if (input.company) conditions.push(ilike(members.company, `%${input.company}%`));
    if (input.uaeAreas && input.uaeAreas.length > 0) conditions.push(inArray(members.uaeArea, input.uaeAreas));
    if (input.keralaDistricts && input.keralaDistricts.length > 0) {
      // `ilike` per selected district, not a strict `inArray` -- real
      // member-entered free text doesn't reliably match the canonical
      // KERALA_DISTRICT_VALUES spelling/case, same reasoning as
      // UAE_EMIRATE_VALUES's own ilike-based business.emirate matching.
      conditions.push(or(...input.keralaDistricts.map((d) => ilike(members.keralaDistrict, d)))!);
    }
    if (input.careerLevel) conditions.push(eq(members.careerLevel, input.careerLevel));
    if (input.membershipType) conditions.push(eq(members.membershipType, input.membershipType));

    if (input.skills && input.skills.length > 0) {
      // Any-of match across the selected skill slugs -- there's no real
      // array column on `members` to do a Postgres array-overlap `&&`
      // against (skills are a normalized member_skills join table, see
      // that schema's own comment); this EXISTS-backed membership check
      // is the equivalent "matches any selected skill" semantics for
      // this schema's actual shape. See BLOCKERS.md.
      const skillMemberRows = await ctx.db
        .selectDistinct({ memberId: memberSkills.memberId })
        .from(memberSkills)
        .innerJoin(skills, eq(memberSkills.skillId, skills.id))
        .where(inArray(skills.slug, input.skills));
      const skillMemberIds = skillMemberRows.map((r) => r.memberId);
      conditions.push(skillMemberIds.length > 0 ? inArray(members.id, skillMemberIds) : sql`false`);
    }

    if (input.personalityWorkStyle) {
      const workStyleRows = await ctx.db
        .select({ memberId: personalityProfiles.memberId })
        .from(personalityProfiles)
        .where(eq(personalityProfiles.workStyle, input.personalityWorkStyle));
      const ids = workStyleRows.map((r) => r.memberId);
      conditions.push(ids.length > 0 ? inArray(members.id, ids) : sql`false`);
    }

    if (input.hasBusiness !== undefined) {
      // `businesses.ownerId` is nullable and `members.userId` can be
      // null too (admin-imported, unclaimed members) -- `eq(col, NULL)`
      // is correctly always-false in Postgres, so an unclaimed member
      // naturally has hasBusiness=false with no extra null-guarding.
      const businessExists = exists(
        ctx.db.select({ id: businesses.id }).from(businesses).where(eq(businesses.ownerId, members.userId))
      );
      conditions.push(input.hasBusiness ? businessExists : not(businessExists));
    }

    if (input.minProfileStrength !== undefined) {
      conditions.push(sql`${profileStrengthSql} >= ${input.minProfileStrength}`);
    }

    const where = and(...conditions);

    const orderBy =
      input.sortBy === 'newest'
        ? [desc(members.createdAt)]
        : input.sortBy === 'name'
          ? [asc(members.name)]
          : input.sortBy === 'profile_strength'
            ? [desc(profileStrengthSql), asc(members.name)]
            : // 'relevance' -- no full-text scoring signal exists anywhere
              // in this schema; same default ordering as `list` above
              // (featured members first, then name).
              [desc(members.isFeatured), asc(members.name)];

    const [rows, totalRows] = await Promise.all([
      ctx.db
        .select({
          id: members.id,
          name: members.name,
          photo: members.photo,
          photoAltText: members.photoAltText,
          careerLevel: members.careerLevel,
          uaeArea: members.uaeArea,
          keralaDistrict: members.keralaDistrict,
          occupation: members.occupation,
          isFeatured: members.isFeatured,
          userId: members.userId,
          visibilityRules: members.visibilityRules,
          profileStrength: profileStrengthSql,
        })
        .from(members)
        .leftJoin(skillCountAgg, eq(skillCountAgg.memberId, members.id))
        .leftJoin(socialCountAgg, eq(socialCountAgg.memberId, members.id))
        .where(where)
        .orderBy(...orderBy)
        .limit(SEARCH_PAGE_SIZE)
        .offset((input.page - 1) * SEARCH_PAGE_SIZE),
      ctx.db
        .select({ total: count() })
        .from(members)
        .leftJoin(skillCountAgg, eq(skillCountAgg.memberId, members.id))
        .leftJoin(socialCountAgg, eq(socialCountAgg.memberId, members.id))
        .where(where),
    ]);

    const total = totalRows[0]?.total ?? 0;
    const memberIds = rows.map((r) => r.id);

    // Top-3-skills-per-card, batched in one query across the whole page
    // (no N+1) -- same proficiency-first ordering as getProfileSkills,
    // via the same proficiencyRank helper.
    const skillRows =
      memberIds.length > 0
        ? await ctx.db
            .select({ memberId: memberSkills.memberId, name: skills.name, slug: skills.slug, proficiencyLevel: memberSkills.proficiencyLevel })
            .from(memberSkills)
            .innerJoin(skills, eq(memberSkills.skillId, skills.id))
            .where(inArray(memberSkills.memberId, memberIds))
        : [];
    const skillsByMember = new Map<string, { name: string; slug: string; proficiencyLevel: string | null }[]>();
    for (const row of skillRows) {
      const list = skillsByMember.get(row.memberId) ?? [];
      list.push({ name: row.name, slug: row.slug, proficiencyLevel: row.proficiencyLevel });
      skillsByMember.set(row.memberId, list);
    }
    for (const list of skillsByMember.values()) {
      list.sort((a, b) => proficiencyRank(b.proficiencyLevel) - proficiencyRank(a.proficiencyLevel));
    }

    const items = rows.map((row) => {
      const relationship = getRelationship(ctx.userId, row.userId);
      const locationVisible = canView(effectiveFieldTier(row.visibilityRules, 'location'), relationship);
      return {
        id: row.id,
        name: row.name,
        photo: row.photo,
        photoAltText: row.photoAltText,
        careerLevel: row.careerLevel,
        occupation: row.occupation,
        isFeatured: row.isFeatured,
        uaeArea: locationVisible ? row.uaeArea : null,
        keralaDistrict: locationVisible ? row.keralaDistrict : null,
        profileStrength: Number(row.profileStrength),
        topSkills: (skillsByMember.get(row.id) ?? []).slice(0, 3),
      };
    });

    return {
      items,
      page: input.page,
      pageSize: SEARCH_PAGE_SIZE,
      total,
      totalPages: Math.max(1, Math.ceil(total / SEARCH_PAGE_SIZE)),
    };
  }),

  // Task 4 -- "members can save search filters." Reuses Classifieds
  // Phase 8's generic `saved_searches` table (already reused a second
  // time by Business Directory Phase 10.3), scoped via `scope` so this
  // list stays independent of either of those — see that column's own
  // schema comment.
  saveSearch: protectedProcedure
    .input(z.object({ title: z.string().trim().min(1).max(200), filters: memberSearchFiltersSchema }))
    .mutation(async ({ ctx, input }) => {
      const [{ total }] = await ctx.db
        .select({ total: count() })
        .from(savedSearches)
        .where(and(eq(savedSearches.userId, ctx.userId), eq(savedSearches.scope, SAVED_SEARCH_SCOPE)));
      if (total >= MAX_SAVED_SEARCHES_PER_USER) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: `You can save up to ${MAX_SAVED_SEARCHES_PER_USER} searches.` });
      }

      const [created] = await ctx.db
        .insert(savedSearches)
        .values({ userId: ctx.userId, title: input.title, queryFilters: input.filters, scope: SAVED_SEARCH_SCOPE })
        .returning();
      return created;
    }),

  getSavedSearches: protectedProcedure.query(async ({ ctx }) => {
    return ctx.db
      .select({ id: savedSearches.id, title: savedSearches.title, queryFilters: savedSearches.queryFilters, createdAt: savedSearches.createdAt })
      .from(savedSearches)
      .where(and(eq(savedSearches.userId, ctx.userId), eq(savedSearches.scope, SAVED_SEARCH_SCOPE)))
      .orderBy(desc(savedSearches.createdAt));
  }),

  deleteSavedSearch: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [deleted] = await ctx.db
        .delete(savedSearches)
        .where(and(eq(savedSearches.id, input.id), eq(savedSearches.userId, ctx.userId), eq(savedSearches.scope, SAVED_SEARCH_SCOPE)))
        .returning({ id: savedSearches.id });
      if (!deleted) throw new TRPCError({ code: 'NOT_FOUND', message: 'Saved search not found' });
      return { id: deleted.id };
    }),

  getById: ownMemberProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select()
        .from(members)
        .where(
          and(
            eq(members.id, input.id),
            eq(members.showOnDirectory, true),
            eq(members.isPubliclyVisible, true)
          )
        )
        .limit(1);

      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Member not found' });

      // Registration Phase 7.4 — feeds discovery.getPopularProfiles'
      // "most-viewed" sort. Same increment-on-read pattern
      // events/jobs/news already use.
      await ctx.db
        .update(members)
        .set({ views: sql`${members.views} + 1` })
        .where(eq(members.id, input.id));

      // Profile Enhancement Phase 1.5 — same event, also logged with a
      // timestamp so profile_views_30d (task 1) can be a genuine
      // windowed count, unlike the lifetime-only counter above. Same
      // unconditional "every getById call counts" semantics as that
      // counter (no self-view exclusion) — kept consistent rather than
      // introducing a second, differently-defined notion of "a view."
      await ctx.db.insert(memberViewLog).values({ memberId: input.id });

      // Engagement Phase 5, re-prompted — Feature 1's own richer "who
      // viewed you" table, capturing viewer identity where available.
      // Same unconditional "every getById call counts" semantics as
      // memberViewLog right above (task's own testing checklist expects
      // a self-view to count too — "view own profile... '1 view' shows
      // in card"). No profile_view notification fires for a self-view
      // (a member doesn't need to be told they viewed themselves).
      if (input.id !== ctx.userId) {
        let viewerMemberId: string | null = null;
        let viewerName: string | null = null;
        let viewerOccupation: string | null = null;
        let viewerPhotoUrl: string | null = null;
        let viewerVerificationLevel: number | null = null;

        if (ctx.userId) {
          const [viewer] = await ctx.db
            .select({ id: members.id, name: members.name, occupation: members.occupation, photo: members.photo, verificationLevel: members.verificationLevel })
            .from(members)
            .where(eq(members.userId, ctx.userId))
            .limit(1);
          if (viewer) {
            viewerMemberId = viewer.id;
            viewerName = viewer.name;
            viewerOccupation = viewer.occupation;
            viewerPhotoUrl = viewer.photo;
            viewerVerificationLevel = viewer.verificationLevel;
          }
        }

        await ctx.db.insert(profileViews).values({
          viewerMemberId,
          viewedMemberId: input.id,
          viewerName,
          viewerOccupation,
          viewerPhotoUrl,
          viewerVerificationLevel,
        });

        if (viewerMemberId && viewerName && row.userId !== ctx.userId) {
          await sendNotification(ctx.db, {
            memberId: input.id,
            type: 'profile_view',
            actorId: viewerMemberId,
            actorName: viewerName,
            title: `${viewerName} viewed your profile`,
            link: `/directory/${viewerMemberId}`,
          });
        }
      }

      return applyVisibility(row, ctx.userId);
    }),

  // Animations & Real-time Phase 1 — "live view counter" polling
  // target, mirroring businesses.getViewCount. Deliberately NOT
  // `getById`: that call increments `views` (and inserts a
  // `memberViewLog`/`profileViews` row) on every call, so polling it to
  // animate the counter would inflate the very number being displayed.
  // Plain side-effect-free select. See BLOCKERS.md #244.
  getViewCount: ownMemberProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db.select({ views: members.views }).from(members).where(eq(members.id, input.id)).limit(1);
      return { views: row?.views ?? 0 };
    }),

  // Registration Phase 2.4 — resolves /[handle]. Deliberately stricter
  // than getById: a private/members-only-to-this-viewer profile 404s
  // here instead of getById's graceful "restricted" partial reveal —
  // task 4's own wording is "404 if not found OR private profile," i.e.
  // a handle shouldn't even confirm a profile exists behind it to a
  // viewer who can't see it. Reuses applyVisibility for identical
  // field-masking once a viewer clears the gate, just with a stricter
  // exit when they don't. See BLOCKERS.md.
  getByHandle: ownMemberProcedure
    .input(z.object({ handle: z.string().trim().toLowerCase() }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select()
        .from(members)
        .where(
          and(
            eq(members.profileHandle, input.handle),
            eq(members.showOnDirectory, true),
            eq(members.isPubliclyVisible, true)
          )
        )
        .limit(1);

      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Member not found' });

      const visible = applyVisibility(row, ctx.userId);
      if (visible.restricted) throw new TRPCError({ code: 'NOT_FOUND', message: 'Member not found' });

      return visible;
    }),

  // Registration Phase 1.5 task 2. Takes only `targetMemberId` — NOT a
  // client-supplied `viewerUserId` the way the brief describes it. This
  // computes "can the *caller* view member X", using the caller's own
  // authenticated `ctx.userId`; accepting an arbitrary viewer id as input
  // would let anyone probe another user's relationship/visibility
  // without authenticating as them. See BLOCKERS.md.
  canViewProfile: ownMemberProcedure
    .input(z.object({ targetMemberId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select({ userId: members.userId, profileVisibility: members.profileVisibility })
        .from(members)
        .where(eq(members.id, input.targetMemberId))
        .limit(1);
      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Member not found' });

      const relationship = getRelationship(ctx.userId, row.userId);
      return { canView: canView(row.profileVisibility, relationship), relationship };
    }),

  // Registration Phase 1.5 task 3 — separate from `updateOwnProfile` so
  // saving a visibility change never has to resend every other profile
  // field. Same ownership pattern (scoped by `ctx.userId`, no id input).
  updateVisibility: protectedProcedure
    .input(
      z.object({
        profileVisibility: z.enum(PROFILE_VISIBILITY_VALUES),
        // partialRecord (not record) — a real subset of keys must be
        // valid input; z.record on a finite enum key requires every key
        // present, which would reject e.g. `{ email: 'private' }` alone.
        visibilityRules: z.partialRecord(z.enum(['email', 'phone', 'whatsapp', 'location']), z.enum(PROFILE_VISIBILITY_VALUES)).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [updated] = await ctx.db
        .update(members)
        .set({
          profileVisibility: input.profileVisibility,
          visibilityRules: input.visibilityRules ?? null,
          updatedAt: new Date(),
        })
        .where(eq(members.userId, ctx.userId))
        .returning();

      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Complete your profile before setting its visibility' });
      // Algolia Search Engine (BLOCKERS.md #248) — a visibility change
      // is the one real trigger that can flip a profile's public-index
      // eligibility without touching any other field `indexMember`
      // itself re-checks (showOnDirectory/isPubliclyVisible/
      // profileVisibility==='public'); re-running it here removes a
      // profile from the public index the moment it goes members-
      // only/private, not just whenever it's next edited.
      void indexMember(updated.id);
      return updated;
    }),

  // Registration Phase 2.4 — public per task 2's own designation (so the
  // /complete-profile input can check as a signed-in user types, without
  // needing a separate auth-gated variant). If the caller already owns
  // the exact handle being checked, it comes back available — re-typing
  // your own current handle while editing shouldn't flash "taken."
  checkHandleAvailability: publicProcedure
    .input(z.object({ handle: z.string().trim().toLowerCase() }))
    .query(async ({ ctx, input }) => {
      if (!isValidHandleFormat(input.handle)) {
        return { available: false, reason: 'invalid' as const };
      }
      if (isReservedHandle(input.handle)) {
        return { available: false, reason: 'reserved' as const };
      }
      const [existing] = await ctx.db
        .select({ userId: members.userId })
        .from(members)
        .where(eq(members.profileHandle, input.handle))
        .limit(1);
      if (existing && existing.userId !== ctx.userId) {
        return { available: false, reason: 'taken' as const };
      }
      return { available: true, reason: null };
    }),

  // Registration Phase 2.4 — same create-on-save upsert-by-userId pattern
  // as updateCompleteProfile/addSkill. `handle` is optional: omitting it
  // is the brief's own "skip" path (task 3), auto-generating
  // firstname_lastname (or firstname_XXXXXX if that's taken/invalid/
  // reserved) instead of leaving profileHandle null forever — see
  // BLOCKERS.md for why this joins with `_`, not the brief's own literal
  // `firstname-lastname` example (a hyphen isn't in task 1's own regex).
  // The DB's unique constraint (not just the pre-check select) is what
  // actually prevents a race between two concurrent claims of the same
  // handle — same "backstop, don't just pre-check" pattern as every
  // other unique-constrained table in this codebase.
  claimHandle: protectedProcedure
    .input(z.object({ handle: z.string().trim().toLowerCase().optional() }))
    .mutation(async ({ ctx, input }) => {
      const [existing] = await ctx.db
        .select({ name: members.name })
        .from(members)
        .where(eq(members.userId, ctx.userId))
        .limit(1);
      const name = existing?.name ?? ctx.session.user.name;

      let handle = input.handle;
      if (handle) {
        if (!isValidHandleFormat(handle)) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'Handles are 3-20 characters: lowercase letters, numbers, underscores.' });
        }
        if (isReservedHandle(handle)) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'That handle is reserved.' });
        }
      } else {
        const base = suggestHandleBase(name);
        let found: string | null = null;
        if (isValidHandleFormat(base) && !isReservedHandle(base)) {
          const [taken] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.profileHandle, base)).limit(1);
          if (!taken) found = base;
        }
        for (let attempt = 0; attempt < 20 && !found; attempt++) {
          const candidate = suggestHandleFallback(name);
          if (isReservedHandle(candidate)) continue;
          const [taken] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.profileHandle, candidate)).limit(1);
          if (!taken) found = candidate;
        }
        if (!found) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Could not generate a handle — try again' });
        handle = found;
      }

      try {
        const [result] = await ctx.db
          .insert(members)
          .values({ userId: ctx.userId, name, profileHandle: handle })
          .onConflictDoUpdate({
            target: members.userId,
            set: { profileHandle: handle, updatedAt: new Date() },
          })
          .returning();
        return result;
      } catch (err) {
        if (getPgErrorCode(err) === UNIQUE_VIOLATION) {
          throw new TRPCError({ code: 'CONFLICT', message: 'That handle was just taken — try another.' });
        }
        throw err;
      }
    }),

  // Backs /profile (Phase: Profile edit page) — a signed-in user with no
  // member record yet (registered but never appeared in the directory)
  // gets `null` here, not a 404; the form treats that as "create on
  // save" rather than an error. Scoped by ctx.userId alone, no id input,
  // so there's no id-guessing surface at all for this one.
  // Advanced Professional Registration Form — a bare "advance to the
  // next wizard step" save (steps 4/5, which have nothing else of their
  // own to persist here since skills/career_timeline entries already
  // save immediately via their own dedicated mutations). Deliberately
  // NOT routed through `updateCompleteProfile` -- that mutation's
  // pre-existing careerLevel/professionalSummary/lookingFor/
  // interestsAreas fields are "omitted means clear" (needed by
  // /complete-profile's own single-page-resend form), so a bare
  // `{registrationStep: N}` call through it would silently null out
  // whatever an earlier wizard step already saved into those columns.
  // A dedicated single-column update sidesteps that conflict entirely
  // rather than forcing every call site to resend the other 4 fields.
  updateRegistrationStep: protectedProcedure
    .input(z.object({ step: z.number().int().min(1).max(6) }))
    .mutation(async ({ ctx, input }) => {
      const [result] = await ctx.db.update(members).set({ registrationStep: input.step, updatedAt: new Date() }).where(eq(members.userId, ctx.userId)).returning({ id: members.id, registrationStep: members.registrationStep });
      if (!result) throw new TRPCError({ code: 'NOT_FOUND', message: 'Complete your profile first.' });
      return result;
    }),

  getOwnProfile: protectedProcedure.query(async ({ ctx }) => {
    const [row] = await ctx.db.select().from(members).where(eq(members.userId, ctx.userId)).limit(1);
    return row ?? null;
  }),

  // Create-on-save via a single atomic upsert targeting the `userId`
  // unique constraint — not a SELECT-then-branch-to-insert-or-update,
  // which would leave a TOCTOU race between the check and the write (two
  // rapid double-clicks on Save could otherwise both see "no row yet"
  // and both try to insert, hitting the unique constraint anyway). No id
  // input on this mutation at all: the write always targets "the row
  // whose userId is mine," so there is structurally no way for one
  // account to reach another account's row through this endpoint,
  // regardless of what's in the request body — a stronger guarantee
  // than the Dashboard's id-plus-ownership-check pattern (BLOCKERS.md
  // #91), not just the same rigor.
  updateOwnProfile: protectedProcedure
    .input(
      z.object({
        name: z.string().trim().min(1).max(255),
        email: z.string().trim().email().max(255).optional(),
        phone: z.string().trim().max(30).optional(),
        whatsapp: z.string().trim().max(30).optional(),
        occupation: z.string().trim().max(500).optional(),
        company: z.string().trim().max(500).optional(),
        uaeArea: z.enum(UAE_AREA_VALUES).optional(),
        keralaDistrict: z.string().trim().max(50).optional(),
        joinedYear: z
          .number()
          .int()
          .min(1900)
          .max(new Date().getFullYear())
          .optional(),
        bio: z.string().trim().max(4000).optional(),
        // PWA & Rich Text Phase 3 — same optional/additive/authoritative-
        // when-present contract as businesses.ts's own `descriptionHtml`.
        // This mutation is a full-replace upsert (every save resends the
        // whole profile, not a partial patch), so unlike updateMyBusiness/
        // jobs.update there's no "only touch if explicitly sent" nuance
        // needed here — `bio` is simply re-derived from `bioHtml`
        // whenever it's present.
        bioHtml: z.string().max(20000).optional(),
        education: z.string().trim().max(2000).optional(),
        experience: z.string().trim().max(2000).optional(),
        showOnDirectory: z.boolean().default(true),
        photo: z
          .object({
            filename: z.string().trim().min(1).max(255),
            contentType: z.enum(['image/jpeg', 'image/png', 'image/gif', 'image/webp']),
            dataBase64: z.string().min(1),
          })
          .optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Phone + WhatsApp get the same UAE mobile rule as registration
      // (REGISTRATION-AUDIT member-profile-edit :: c). Empty means "clear it".
      const normalizePhoneField = (raw: string | undefined): string | null | undefined => {
        if (raw === undefined) return undefined;
        if (raw === '') return null;
        const normalized = normalizeUaeMobile(raw);
        if (!normalized) throw new TRPCError({ code: 'BAD_REQUEST', message: MOBILE_ERROR });
        return normalized;
      };
      const phone = normalizePhoneField(input.phone);
      const whatsapp = normalizePhoneField(input.whatsapp);

      // Only needed to know what to clean up if the photo is being
      // replaced — the upsert itself doesn't depend on this read, so a
      // race here just means an old file is occasionally left orphaned
      // rather than a correctness problem.
      const [existing] = await ctx.db.select({ photo: members.photo }).from(members).where(eq(members.userId, ctx.userId)).limit(1);

      let photoUrl: string | undefined;
      if (input.photo) {
        await checkPhotoUploadRateLimit(ctx.userId);
        const buffer = Buffer.from(input.photo.dataBase64, 'base64');
        if (buffer.length === 0) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Photo is empty' });
        if (buffer.length > MAX_UPLOAD_BYTES) {
          throw new TRPCError({ code: 'PAYLOAD_TOO_LARGE', message: 'Photo must be 5MB or smaller' });
        }
        const ext = MIME_TO_EXT[input.photo.contentType];
        const key = `members/${randomUUID()}.${ext}`;
        photoUrl = await uploadBuffer(buffer, key, input.photo.contentType);
      }

      const { plain: bioPlain, html: bioHtml } = resolveRichTextFields(input.bio, input.bioHtml, 4000);

      const patch = {
        name: input.name,
        email: input.email ?? null,
        phone: phone ?? null,
        whatsapp: whatsapp ?? null,
        occupation: input.occupation ?? null,
        company: input.company ?? null,
        uaeArea: input.uaeArea ?? null,
        keralaDistrict: input.keralaDistrict ?? null,
        joinedYear: input.joinedYear ?? null,
        bio: bioPlain,
        bioHtml,
        education: input.education ?? null,
        experience: input.experience ?? null,
        // Single combined toggle in the UI — showOnDirectory and
        // isPubliclyVisible both gate the same public-list/getById
        // query identically today (see `list`'s `where`), so exposing
        // them as two separate checkboxes would just be confusing
        // without any real behavioral difference. See BLOCKERS.md.
        showOnDirectory: input.showOnDirectory,
        isPubliclyVisible: input.showOnDirectory,
      };

      const [result] = await ctx.db
        .insert(members)
        .values({ userId: ctx.userId, ...patch, photo: photoUrl ?? null })
        .onConflictDoUpdate({
          target: members.userId,
          set: { ...patch, updatedAt: new Date(), ...(photoUrl ? { photo: photoUrl } : {}) },
        })
        .returning();

      if (photoUrl && existing?.photo) {
        await deleteStoredFile(existing.photo, 'members/');
      }

      // Profile Enhancement Phase 2.6 — "Verified Identity"/"Profile
      // Complete" both key off fields this mutation can change.
      await awardBadgesForUser(ctx.db, ctx.userId);
      // Profile Enhancement Phase 2.7 task 6 — occupation/company/bio all
      // feed the similarity text, so any save here can shift this
      // member's (and, via corpus-wide IDF, everyone's) vector.
      await recomputeAllProfileEmbeddings(ctx.db);
      // Hyper-Personalization Phase 3.1 task 4 — occupation/company/area
      // all feed recommendation scoring, so any save here can shift this
      // member's own recommendations.
      await generateRecommendationsForMember(ctx.db, result.id);
      // Hyper-Personalization Phase 3.3 task 4 — "regenerate ... on-demand
      // when profile updates," same in-process (no BullMQ hop) call
      // shape as generateRecommendationsForMember right above.
      await generateFeedForMember(ctx.db, result.id);
      // Advanced Security Phase 4, re-prompted — task's own "Profile
      // update (engagement_bonus += 1)" trigger.
      await recomputeTrustScore(ctx.db, result.id, { bumpEngagement: true });
      return result;
    }),

  // Registration Phase 2.1 — backs /complete-profile. Same create-on-save
  // upsert pattern as updateOwnProfile (targets the userId unique
  // constraint, no id input), since a brand-new OAuth signup reaching this
  // page has no member row yet. Falls back to the session's own name for
  // that insert path — this page never asks for a name, unlike the /profile
  // form. Recomputes profileCompletenessScore from the *merged* row (the
  // fields this mutation sets plus the pre-existing photo/uaeArea from
  // /profile), not just the 4 fields in `input`, so a user who already set
  // a photo before ever reaching onboarding gets credit for it immediately.
  /** Asked before the account is made, so a repeated mobile number never leaves a half-made account. Limited, so it cannot be used to look numbers up. */
  mobileTaken: publicProcedure.input(z.object({ mobile: z.string().trim().min(1).max(40) })).mutation(async ({ ctx, input }) => {
    const limit = await checkRateLimit(`members:mobile-taken:ip:${ctx.clientIp}`, 20, 60 * 60);
    const phone = normalizeUaeMobile(input.mobile);
    // Over the limit: no answer. registerSimple still refuses a repeated number.
    return { taken: limit.allowed && !!phone && (await mobileInUse(ctx.db, phone, ctx.userId)) };
  }),

  // Single-page registration: runs right after authClient.signUp.email (or for a signed-in visitor who never finished).
  // Writes only the simple-form fields into the existing members row; legacy wizard columns are left untouched.
  registerSimple: protectedProcedure
    .input(
      z.object({
        name: z.string().transform(stripTags).pipe(z.string().trim().min(2, 'Enter your full name.').max(255)),
        mobile: z.string().trim().min(1).max(40),
        uaeArea: z.enum(UAE_AREA_VALUES),
        homeCountry: z.string().transform(stripTags).pipe(z.string().trim().min(2, 'Enter your home country.').max(HOME_MAX.country)),
        homeState: z.string().transform(stripTags).pipe(z.string().trim().min(2, 'Enter your home state.').max(HOME_MAX.state)),
        homePlace: z.string().transform(stripTags).pipe(z.string().trim().min(2, 'Enter your home town or village.').max(HOME_MAX.place)),
        memberType: z.enum(['professional', 'business_owner', 'housewife', 'student']),
        profession: z.string().trim().max(150).optional(),
        businessName: z.string().trim().max(200).optional(),
        /** The edit key of a registration made on this device: proof that it is theirs. */
        editKey: z.string().max(200).optional(),
        consent: z.literal(true),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const phone = normalizeUaeMobile(input.mobile);
      if (!phone) throw new TRPCError({ code: 'BAD_REQUEST', message: MOBILE_ERROR });
      if (input.memberType === 'professional' && !input.profession) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Enter your profession.' });
      const occupation = input.memberType === 'professional' ? input.profession! : input.memberType === 'business_owner' ? 'Business owner' : input.memberType === 'housewife' ? 'Housewife' : 'Student';
      const company = input.memberType === 'business_owner' && input.businessName ? input.businessName : null;
      const home = formatHome({ place: input.homePlace, state: input.homeState, country: input.homeCountry });
      // The profile column is short; the membership keeps the full text.
      const values = { name: input.name, phone, uaeArea: input.uaeArea, keralaDistrict: home.slice(0, 50), occupation, company, registrationType: input.memberType, registrationStep: 6 };
      await ctx.db.transaction(async (tx) => {
        // Two people sending the same number at the same moment: the second one waits, then is refused.
        await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${'member-mobile:' + phone}))`);
        if (await mobileInUse(tx as unknown as typeof Db, phone, ctx.userId)) throw new TRPCError({ code: 'CONFLICT', message: MOBILE_TAKEN });
        await tx.insert(members).values({ userId: ctx.userId, ...values }).onConflictDoUpdate({ target: members.userId, set: { ...values, updatedAt: new Date() } });
      });
      const now = new Date();
      await ctx.db
        .insert(userComplianceStatus)
        .values({ userId: ctx.userId, hasAgreedToPrivacyPolicy: true, hasAgreedToDataProcessing: true, agreedAt: now })
        .onConflictDoUpdate({ target: userComplianceStatus.userId, set: { hasAgreedToPrivacyPolicy: true, hasAgreedToDataProcessing: true, agreedAt: now } });
      // Signing up is also joining the group: the same details give the membership number. Null only when the
      // WhatsApp number already belongs to a member with another name; the account itself is still created.
      const membership = await registerGroupMember(
        ctx.db,
        { fullName: input.name.slice(0, 200), whatsappNumber: phone, uaeLocation: input.uaeArea, keralaLocation: home, homeCountry: input.homeCountry, homeState: input.homeState, profession: occupation },
        ctx.userId,
        input.editKey
      ).catch((err) => {
        if (err instanceof TRPCError && err.code === 'CONFLICT') return null;
        throw err;
      });
      return { ok: true as const, memberNo: membership?.savedToProfile ? membership.memberNo : null, groupUrl: await getGroupInvite() };
    }),

  updateCompleteProfile: protectedProcedure
    .input(
      z.object({
        careerLevel: z.enum(CAREER_LEVEL_VALUES).optional(),
        // Raised 200 -> 500 for Profile Enhancement Phase 1.2 — the AI
        // summary generator's own 50-80 word target (~450-500 characters
        // of real English prose) wouldn't reliably fit under the old
        // 200-char cap, which predates this feature. See BLOCKERS.md.
        professionalSummary: z.string().trim().max(500).optional(),
        lookingFor: z.string().trim().max(500).optional(),
        interestsAreas: z.string().trim().max(1000).optional(),
        // Registration Phase 2.3 — restricted to jpeg/png (not the 4 types
        // /profile's own uploader accepts) since this field is always fed
        // by PhotoCropModal's canvas export, which only ever produces
        // JPEG. photoAltText's presence is enforced below, not in the
        // schema, since it's only required *when* a new photo is sent —
        // a save with no `photo` shouldn't demand alt text for a photo
        // that isn't changing.
        photo: z
          .object({
            filename: z.string().trim().min(1).max(255),
            contentType: z.enum(['image/jpeg', 'image/png']),
            dataBase64: z.string().min(1),
          })
          .optional(),
        photoAltText: z.string().trim().min(1).max(300).optional(),
        // Advanced Professional Registration Form — wizard fields folded
        // into this same upsert-on-save mutation rather than a second
        // one, so the wizard's progressive per-step saves (steps 1, 3,
        // 6) all go through the one procedure that already does the
        // create-on-save/badges/embeddings/recommendations/feed/trust
        // side-effect cascade this table's onboarding writes need.
        professionalRole: z.enum(PROFESSIONAL_ROLE_VALUES).optional(),
        freelanceServiceType: z.enum(FREELANCE_SERVICE_TYPE_VALUES).optional(),
        // Dynamic Profession/Role Management — optional pick from the
        // new admin-managed `professions` catalog (role-selection-step's
        // own optional picker). Same conditional-spread "only touch when
        // present" handling as professionalRole/freelanceServiceType
        // above, not the 4-legacy-field "omitted means clear" contract.
        professionId: z.string().uuid().optional(),
        occupation: z.string().trim().max(500).optional(),
        phone: z.string().trim().max(30).optional(),
        uaeArea: z.enum(UAE_AREA_VALUES).optional(),
        relocationPreference: z.enum(RELOCATION_PREFERENCE_VALUES).optional(),
        employmentTypesInterested: z.array(z.enum(JOB_TYPE_VALUES)).max(JOB_TYPE_VALUES.length).optional(),
        jobCategoriesInterested: z.array(z.enum(JOB_CATEGORY_VALUES)).max(JOB_CATEGORY_VALUES.length).optional(),
        workArrangementsInterested: z.array(z.enum(WORK_ARRANGEMENT_VALUES)).max(WORK_ARRANGEMENT_VALUES.length).optional(),
        salaryExpectationMin: z.number().int().min(0).optional(),
        salaryExpectationMax: z.number().int().min(0).optional(),
        salaryExpectationFlexible: z.boolean().optional(),
        noticePeriod: z.enum(NOTICE_PERIOD_VALUES).optional(),
        openToWork: z.boolean().optional(),
        registrationStep: z.number().int().min(1).max(6).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (input.photo && !input.photoAltText) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Add alt text for your photo.' });
      }
      if (input.salaryExpectationMin != null && input.salaryExpectationMax != null && input.salaryExpectationMin > input.salaryExpectationMax) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Minimum salary expectation must not exceed the maximum.' });
      }

      const [existing] = await ctx.db
        .select({ id: members.id, name: members.name, photo: members.photo, uaeArea: members.uaeArea })
        .from(members)
        .where(eq(members.userId, ctx.userId))
        .limit(1);

      // Same "leave untouched unless a new one is sent" handling as
      // updateOwnProfile's own photo field — unlike career_level/summary/
      // etc. below, a save that doesn't include a new photo must not
      // null out the existing one (this form doesn't resend the whole
      // photo on every keystroke the way it does for the text fields).
      let photoUrl: string | undefined;
      if (input.photo) {
        await checkPhotoUploadRateLimit(ctx.userId);
        const buffer = Buffer.from(input.photo.dataBase64, 'base64');
        if (buffer.length === 0) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Photo is empty' });
        if (buffer.length > MAX_UPLOAD_BYTES) {
          throw new TRPCError({ code: 'PAYLOAD_TOO_LARGE', message: 'Photo must be 5MB or smaller' });
        }
        const ext = MIME_TO_EXT[input.photo.contentType];
        const key = `members/${randomUUID()}.${ext}`;
        photoUrl = await uploadBuffer(buffer, key, input.photo.contentType);
      }

      const patch = {
        careerLevel: input.careerLevel ?? null,
        professionalSummary: input.professionalSummary || null,
        lookingFor: input.lookingFor || null,
        interestsAreas: input.interestsAreas || null,
        ...(photoUrl ? { photo: photoUrl, photoAltText: input.photoAltText! } : {}),
        // Advanced Professional Registration Form — unlike the 4 fields
        // above (this mutation's pre-existing contract: /complete-profile
        // is one page that always resends its whole local form state, so
        // an absent field really does mean "cleared"), the wizard calls
        // this same mutation once per step with only THAT step's own
        // fields. `?? null` on these would silently wipe out whatever an
        // earlier step already saved (e.g. step 3's save has no
        // `professionalRole` field at all, and would null out what step
        // 1 just set). Conditional spread instead — only touch a column
        // when its field was actually present in this call.
        ...(input.professionalRole !== undefined ? { professionalRole: input.professionalRole } : {}),
        ...(input.freelanceServiceType !== undefined ? { freelanceServiceType: input.freelanceServiceType } : {}),
        ...(input.professionId !== undefined ? { professionId: input.professionId } : {}),
        ...(input.occupation !== undefined ? { occupation: input.occupation || null } : {}),
        ...(input.phone !== undefined ? { phone: input.phone || null } : {}),
        ...(input.uaeArea !== undefined ? { uaeArea: input.uaeArea } : {}),
        ...(input.relocationPreference !== undefined ? { relocationPreference: input.relocationPreference } : {}),
        ...(input.employmentTypesInterested !== undefined ? { employmentTypesInterested: input.employmentTypesInterested } : {}),
        ...(input.jobCategoriesInterested !== undefined ? { jobCategoriesInterested: input.jobCategoriesInterested } : {}),
        ...(input.workArrangementsInterested !== undefined ? { workArrangementsInterested: input.workArrangementsInterested } : {}),
        ...(input.salaryExpectationMin !== undefined ? { salaryExpectationMin: input.salaryExpectationMin } : {}),
        ...(input.salaryExpectationMax !== undefined ? { salaryExpectationMax: input.salaryExpectationMax } : {}),
        ...(input.salaryExpectationFlexible !== undefined ? { salaryExpectationFlexible: input.salaryExpectationFlexible } : {}),
        ...(input.noticePeriod !== undefined ? { noticePeriod: input.noticePeriod } : {}),
        ...(input.openToWork !== undefined ? { openToWork: input.openToWork } : {}),
        ...(input.registrationStep !== undefined ? { registrationStep: input.registrationStep } : {}),
      };
      const skillsCount = existing ? await countMemberSkills(ctx.db, existing.id) : 0;
      const score = computeCompletenessScore({
        photo: photoUrl ?? existing?.photo ?? null,
        uaeArea: 'uaeArea' in patch ? (patch.uaeArea ?? null) : (existing?.uaeArea ?? null),
        careerLevel: patch.careerLevel,
        professionalSummary: patch.professionalSummary,
        interestsAreas: patch.interestsAreas,
        skillsCount,
      });

      const [result] = await ctx.db
        .insert(members)
        .values({ userId: ctx.userId, name: existing?.name ?? ctx.session.user.name, ...patch, profileCompletenessScore: score })
        .onConflictDoUpdate({
          target: members.userId,
          set: { ...patch, profileCompletenessScore: score, updatedAt: new Date() },
        })
        .returning();

      if (photoUrl && existing?.photo) {
        await deleteStoredFile(existing.photo, 'members/');
      }

      // Profile Enhancement Phase 2.6 — "Profile Complete" keys off the
      // completeness score this mutation just recomputed.
      await awardBadgesForUser(ctx.db, ctx.userId);
      // Profile Enhancement Phase 2.7 task 6 — professionalSummary feeds
      // the similarity text directly.
      await recomputeAllProfileEmbeddings(ctx.db);
      // Hyper-Personalization Phase 3.1 task 4 — careerLevel/
      // professionalSummary both feed recommendation scoring.
      await generateRecommendationsForMember(ctx.db, result.id);
      // Hyper-Personalization Phase 3.3 task 4 — same on-demand trigger.
      await generateFeedForMember(ctx.db, result.id);
      // Advanced Security Phase 4, re-prompted — same engagement_bonus
      // trigger as updateOwnProfile above.
      await recomputeTrustScore(ctx.db, result.id, { bumpEngagement: true });
      // Engagement Phase 5, re-prompted — task 3's own "Profile 100%
      // complete" trigger.
      await checkProfileCompleteAchievement(ctx.db, result.id, score);
      // Algolia Search Engine (BLOCKERS.md #248) — this is the one
      // real "create-on-save/badges/embeddings/recommendations/feed/
      // trust side-effect cascade" mutation (this procedure's own
      // header comment) that every registration wizard step and full
      // profile edit ultimately goes through, so it's the single real
      // hook point that keeps the profiles index in sync on both
      // create and update. Inert (no-op) without real Algolia
      // credentials.
      void indexMember(result.id);
      return result;
    }),

  // Registration Phase 2.2. Same create-on-save upsert-by-userId pattern
  // as updateCompleteProfile — a member adding their first skill before
  // ever saving /complete-profile still needs somewhere for the link to
  // point. "Upsert by slug" (brief's own words) means a skill typed that
  // isn't in the seeded catalog gets created, not rejected — the
  // autocomplete only *suggests* existing skills, it doesn't restrict
  // input to them. Re-adding an already-added skill updates its
  // proficiency instead of erroring (onConflictDoUpdate on the real
  // member_skills unique constraint), so the UI can reuse this one
  // mutation for both "add" and "change proficiency." See BLOCKERS.md.
  addSkill: protectedProcedure
    .input(
      z.object({
        name: z.string().trim().min(1).max(100),
        proficiencyLevel: z.enum(SKILL_PROFICIENCY_VALUES).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const slug = slugify(input.name);
      if (!slug) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Enter a valid skill name.' });

      const [member] = await ctx.db
        .insert(members)
        .values({ userId: ctx.userId, name: ctx.session.user.name })
        .onConflictDoUpdate({ target: members.userId, set: { updatedAt: new Date() } })
        .returning({ id: members.id });

      const [insertedSkill] = await ctx.db.insert(skills).values({ name: input.name.trim(), slug }).onConflictDoNothing({ target: skills.slug }).returning();
      const skill = insertedSkill ?? (await ctx.db.select().from(skills).where(eq(skills.slug, slug)).limit(1))[0];
      if (!skill) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Could not resolve skill' });

      const [alreadyLinked] = await ctx.db
        .select({ id: memberSkills.id })
        .from(memberSkills)
        .where(and(eq(memberSkills.memberId, member.id), eq(memberSkills.skillId, skill.id)))
        .limit(1);

      if (!alreadyLinked) {
        const existingCount = await countMemberSkills(ctx.db, member.id);
        if (existingCount >= 15) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'You can add up to 15 skills.' });
        }
      }

      await ctx.db
        .insert(memberSkills)
        .values({ memberId: member.id, skillId: skill.id, proficiencyLevel: input.proficiencyLevel ?? null })
        .onConflictDoUpdate({
          target: [memberSkills.memberId, memberSkills.skillId],
          set: { proficiencyLevel: input.proficiencyLevel ?? null },
        });

      const skillsCount = await countMemberSkills(ctx.db, member.id);
      const [row] = await ctx.db
        .select({ photo: members.photo, uaeArea: members.uaeArea, careerLevel: members.careerLevel, professionalSummary: members.professionalSummary, interestsAreas: members.interestsAreas })
        .from(members)
        .where(eq(members.id, member.id))
        .limit(1);
      const score = computeCompletenessScore({ ...row!, skillsCount });
      await ctx.db.update(members).set({ profileCompletenessScore: score, updatedAt: new Date() }).where(eq(members.id, member.id));

      // Profile Enhancement Phase 2.6 — "Skill Master".
      await awardBadgesForUser(ctx.db, ctx.userId);
      // Profile Enhancement Phase 2.7 task 6 — skills are part of the
      // similarity text.
      await recomputeAllProfileEmbeddings(ctx.db);
      // Hyper-Personalization Phase 3.1 task 4 — skills are the primary
      // recommendation-scoring signal.
      await generateRecommendationsForMember(ctx.db, member.id);
      // Hyper-Personalization Phase 3.3 task 4 — same reasoning, for feed
      // scoring.
      await generateFeedForMember(ctx.db, member.id);
      // Advanced Security Phase 4, re-prompted — skill count is this
      // app's disclosed endorsement_bonus proxy (see trust-score.ts).
      await recomputeTrustScore(ctx.db, member.id);
      // Engagement Phase 5, re-prompted — adding a skill can be the
      // action that newly pushes completeness to 100% (removeSkill
      // below never can, so it's not checked there).
      await checkProfileCompleteAchievement(ctx.db, member.id, score);
      return { skillId: skill.id, name: skill.name, slug: skill.slug, proficiencyLevel: input.proficiencyLevel ?? null };
    }),

  removeSkill: protectedProcedure
    .input(z.object({ skillId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [member] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
      if (!member) throw new TRPCError({ code: 'NOT_FOUND', message: 'Complete your profile before managing skills' });

      await ctx.db.delete(memberSkills).where(and(eq(memberSkills.memberId, member.id), eq(memberSkills.skillId, input.skillId)));

      const skillsCount = await countMemberSkills(ctx.db, member.id);
      const [row] = await ctx.db
        .select({ photo: members.photo, uaeArea: members.uaeArea, careerLevel: members.careerLevel, professionalSummary: members.professionalSummary, interestsAreas: members.interestsAreas })
        .from(members)
        .where(eq(members.id, member.id))
        .limit(1);
      const score = computeCompletenessScore({ ...row!, skillsCount });
      await ctx.db.update(members).set({ profileCompletenessScore: score, updatedAt: new Date() }).where(eq(members.id, member.id));

      // Profile Enhancement Phase 2.7 task 6 — a removed skill should
      // stop counting toward this member's similarity text too.
      await recomputeAllProfileEmbeddings(ctx.db);
      // Hyper-Personalization Phase 3.1 task 4 — same reasoning, for
      // recommendation scoring.
      await generateRecommendationsForMember(ctx.db, member.id);
      // Hyper-Personalization Phase 3.3 task 4 — same reasoning, for feed
      // scoring.
      await generateFeedForMember(ctx.db, member.id);
      // Advanced Security Phase 4, re-prompted — same endorsement_bonus
      // proxy reasoning as addSkill above.
      await recomputeTrustScore(ctx.db, member.id);
      return { skillId: input.skillId };
    }),

  // Public — reused by both /directory/[id] (any viewer, any member) and
  // /complete-profile (viewing your own). Respects the same profile-level
  // visibility gate as getById/list: a restricted profile's skills are
  // just as much "about the member" as their bio, so a private profile's
  // skills shouldn't leak to a viewer who couldn't see the rest of it
  // either. Sorted expert-first per task 5 ("sorted by proficiency").
  getProfileSkills: ownMemberProcedure
    .input(z.object({ memberId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [member] = await ctx.db
        .select({ userId: members.userId, profileVisibility: members.profileVisibility })
        .from(members)
        .where(eq(members.id, input.memberId))
        .limit(1);
      if (!member) throw new TRPCError({ code: 'NOT_FOUND', message: 'Member not found' });

      const relationship = getRelationship(ctx.userId, member.userId);
      if (!canView(member.profileVisibility, relationship)) return [];

      const rows = await ctx.db
        .select({ skillId: skills.id, name: skills.name, slug: skills.slug, proficiencyLevel: memberSkills.proficiencyLevel })
        .from(memberSkills)
        .innerJoin(skills, eq(memberSkills.skillId, skills.id))
        .where(eq(memberSkills.memberId, input.memberId));

      return rows.sort((a, b) => proficiencyRank(b.proficiencyLevel) - proficiencyRank(a.proficiencyLevel) || a.name.localeCompare(b.name));
    }),

  // Profile Enhancement Phase 2.7 task 4 — reads the vectors
  // recomputeAllProfileEmbeddings keeps in sync on every profile save
  // above; this procedure does no vectorization itself, just cosine
  // similarity over already-stored JSON arrays. Candidates are gated by
  // the same public-directory visibility rule discovery.getRecommendations
  // (Registration Phase 7.4) already uses — a private/members-only
  // profile shouldn't surface as someone's "similar professional" any
  // more than it should in that engine. Distinct from getRecommendations:
  // that one scores discrete rule-based signals (shared skill count,
  // same area, same career level, verified badge); this one measures
  // real text similarity across the member's full profile narrative, a
  // genuinely different technique, not a duplicate of the same feature.
  findSimilarProfiles: ownMemberProcedure
    .input(z.object({ memberId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [target] = await ctx.db.select({ id: members.id, embeddingVector: profileEmbeddings.embeddingVector }).from(members).innerJoin(profileEmbeddings, eq(profileEmbeddings.memberId, members.id)).where(eq(members.id, input.memberId)).limit(1);
      // No stored vector yet (never saved since this phase shipped) — no
      // error, just nothing to recommend yet, same "empty until computed"
      // shape as getTrendingSkills returning [] for an empty catalog.
      if (!target) return [];

      const targetVector: number[] = JSON.parse(target.embeddingVector);

      const candidates = await ctx.db
        .select({
          id: members.id,
          name: members.name,
          photo: members.photo,
          photoAltText: members.photoAltText,
          occupation: members.occupation,
          careerLevel: members.careerLevel,
          uaeArea: members.uaeArea,
          profileHandle: members.profileHandle,
          embeddingVector: profileEmbeddings.embeddingVector,
        })
        .from(members)
        .innerJoin(profileEmbeddings, eq(profileEmbeddings.memberId, members.id))
        .where(publicMemberWhere);

      const scored = candidates
        .filter((c) => c.id !== input.memberId)
        .map((c) => ({ ...c, similarity: cosineSimilarity(targetVector, JSON.parse(c.embeddingVector)) }))
        .filter((c) => c.similarity > 0)
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, 10);

      return scored.map((c) => ({
        id: c.id,
        name: c.name,
        photo: c.photo,
        photoAltText: c.photoAltText,
        occupation: c.occupation,
        careerLevel: c.careerLevel,
        uaeArea: c.uaeArea,
        profileHandle: c.profileHandle,
        // Rounded whole-number percentage — a UI badge ("87% match"), not
        // a raw cosine float, is what task 5's card actually displays.
        similarityScore: Math.round(c.similarity * 100),
      }));
    }),

  // Hyper-Personalization Phase 3.1 task 3 — member-scoped (ctx.userId ->
  // own memberId, no client-suppliable target id, same ownership
  // pattern as getOwnProfile/addSkill). `type` filters to one of the 4
  // enum values; omitted returns every type mixed, sorted by score —
  // batched per-type display joins below (job/business/connection/
  // event), not a join per row, same "no N+1" convention as
  // discovery.ts. A recommendation whose target was deleted/unpublished
  // since the last recompute is silently skipped rather than crashing
  // the whole page; the next recompute prunes it for good.
  getRecommendations: protectedProcedure
    .input(
      z.object({
        type: z.enum(RECOMMENDATION_TYPE_VALUES).optional(),
        page: z.number().int().min(1).default(1),
      })
    )
    .query(async ({ ctx, input }) => {
      const [member] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
      if (!member) return { items: [], hasMore: false };

      const where = input.type
        ? and(eq(recommendations.memberId, member.id), eq(recommendations.dismissed, false), eq(recommendations.type, input.type))
        : and(eq(recommendations.memberId, member.id), eq(recommendations.dismissed, false));

      const rows = await ctx.db
        .select()
        .from(recommendations)
        .where(where)
        .orderBy(desc(recommendations.score))
        .limit(RECOMMENDATIONS_PAGE_SIZE + 1)
        .offset((input.page - 1) * RECOMMENDATIONS_PAGE_SIZE);

      const hasMore = rows.length > RECOMMENDATIONS_PAGE_SIZE;
      const page = rows.slice(0, RECOMMENDATIONS_PAGE_SIZE);

      const jobIds = page.filter((r) => r.type === 'job').map((r) => r.targetId);
      const businessIds = page.filter((r) => r.type === 'business').map((r) => r.targetId);
      const connectionIds = page.filter((r) => r.type === 'connection').map((r) => r.targetId);
      const eventIds = page.filter((r) => r.type === 'event').map((r) => r.targetId);

      const [jobRows, businessRows, connectionRows, eventRows] = await Promise.all([
        jobIds.length ? ctx.db.select({ id: jobs.id, title: jobs.title, company: jobs.company, area: jobs.area }).from(jobs).where(inArray(jobs.id, jobIds)) : Promise.resolve([]),
        businessIds.length
          ? ctx.db.select({ id: businesses.id, name: businesses.name, logoUrl: businesses.logoUrl, category: businesses.category }).from(businesses).where(inArray(businesses.id, businessIds))
          : Promise.resolve([]),
        connectionIds.length
          ? ctx.db
              .select({ id: members.id, name: members.name, photo: members.photo, photoAltText: members.photoAltText, occupation: members.occupation, profileHandle: members.profileHandle })
              .from(members)
              .where(and(inArray(members.id, connectionIds), publicMemberWhere))
          : Promise.resolve([]),
        eventIds.length ? ctx.db.select({ id: events.id, title: events.title, startDate: events.startDate, city: events.city }).from(events).where(inArray(events.id, eventIds)) : Promise.resolve([]),
      ]);

      const jobById = new Map(jobRows.map((r) => [r.id, r]));
      const businessById = new Map(businessRows.map((r) => [r.id, r]));
      const connectionById = new Map(connectionRows.map((r) => [r.id, r]));
      const eventById = new Map(eventRows.map((r) => [r.id, r]));

      const items = page
        .map((rec) => {
          const target =
            rec.type === 'job'
              ? jobById.get(rec.targetId)
              : rec.type === 'business'
                ? businessById.get(rec.targetId)
                : rec.type === 'connection'
                  ? connectionById.get(rec.targetId)
                  : eventById.get(rec.targetId);
          if (!target) return null;
          return {
            id: rec.id,
            type: rec.type,
            targetId: rec.targetId,
            score: Number(rec.score),
            reasons: rec.reason ? rec.reason.split('; ').filter(Boolean) : [],
            seen: rec.seen,
            target,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      return { items, hasMore };
    }),

  // Hyper-Personalization Phase 3.1 task 3 — ownership enforced via the
  // WHERE clause itself (memberId must match the caller's own row), same
  // "no cross-account write" pattern as removeSkill's memberId scoping,
  // not a separate pre-check-then-trust-the-id.
  dismissRecommendation: protectedProcedure
    .input(z.object({ recommendationId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [member] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
      if (!member) throw new TRPCError({ code: 'NOT_FOUND', message: 'Complete your profile first.' });
      await ctx.db
        .update(recommendations)
        .set({ dismissed: true })
        .where(and(eq(recommendations.id, input.recommendationId), eq(recommendations.memberId, member.id)));
      return { recommendationId: input.recommendationId };
    }),

  markRecommendationSeen: protectedProcedure
    .input(z.object({ recommendationId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [member] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
      if (!member) throw new TRPCError({ code: 'NOT_FOUND', message: 'Complete your profile first.' });
      await ctx.db
        .update(recommendations)
        .set({ seen: true })
        .where(and(eq(recommendations.id, input.recommendationId), eq(recommendations.memberId, member.id)));
      return { recommendationId: input.recommendationId };
    }),

  // Hyper-Personalization Phase 3.4 task 2 — sends the member's own
  // occupation/skills/experience/career_level to Claude Haiku for 3 career
  // progression paths + a skill-gap analysis. Same self-service
  // reconciliation as every other AI procedure in this codebase
  // (getProfileOptimizationSuggestions, generateProfileSummary): no
  // member_id input, resolved from ctx.userId instead.
  //
  // Task 5's "1 generation per week per user" is enforced with the same
  // checkRateLimit primitive every other rate-limited action in this
  // router uses (amount=1, a 7-day window IS the "once a week" cap, no
  // separate staleness check needed). A request that lands inside an
  // already-consumed window doesn't hard-fail though — it just returns
  // the existing cached row, since re-showing what's already there is a
  // better experience than a 429 for a member who simply revisits the
  // page. TOO_MANY_REQUESTS is only actually thrown in the edge case
  // where the counter says the week's generation is used up but no
  // cached row exists to fall back to (e.g. a prior attempt's Haiku call
  // or DB write failed after the counter had already incremented).
  generateCareerSuggestions: protectedProcedure.mutation(async ({ ctx }) => {
    const [member] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
    if (!member) throw new TRPCError({ code: 'NOT_FOUND', message: 'Complete your profile first.' });

    if (!isCareerAiConfigured()) {
      throw new TRPCError({
        code: 'PRECONDITION_FAILED',
        message: "Career path suggestions aren't available yet — this feature needs an Anthropic API key that hasn't been configured.",
      });
    }

    const rateLimit = await checkRateLimit(`career-suggestions:member:${member.id}`, 1, 7 * 24 * 60 * 60);
    if (!rateLimit.allowed) {
      const [existing] = await ctx.db.select().from(careerSuggestions).where(eq(careerSuggestions.memberId, member.id)).limit(1);
      if (existing) return existing;
      throw new TRPCError({
        code: 'TOO_MANY_REQUESTS',
        message: `You can only generate new career suggestions once a week. Try again in ${formatRetryAfter(rateLimit.retryAfterSeconds)}.`,
      });
    }

    const [memberRow] = await ctx.db
      .select({ occupation: members.occupation, careerLevel: members.careerLevel, experience: members.experience })
      .from(members)
      .where(eq(members.id, member.id))
      .limit(1);
    const skillRows = await ctx.db
      .select({ name: skills.name })
      .from(memberSkills)
      .innerJoin(skills, eq(memberSkills.skillId, skills.id))
      .where(eq(memberSkills.memberId, member.id));

    const result = await generateCareerSuggestionsFromAi({
      occupation: memberRow?.occupation ?? null,
      careerLevel: memberRow?.careerLevel ?? null,
      experience: memberRow?.experience ?? null,
      skillNames: skillRows.map((r) => r.name),
    });
    if (!result) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Could not generate career suggestions right now.' });

    const generatedAt = new Date();
    const values = {
      memberId: member.id,
      currentRole: memberRow?.occupation ?? null,
      suggestedRoles: result.suggestedRoles,
      skillGaps: result.skillGaps,
      actionPlan: result.actionPlan,
      generatedAt,
      updatedAt: generatedAt,
    };
    const [row] = await ctx.db
      .insert(careerSuggestions)
      .values(values)
      .onConflictDoUpdate({ target: careerSuggestions.memberId, set: values })
      .returning();

    return row;
  }),

  // Unbriefed but necessary — same category as getProfileOptimizationSuggestions/
  // getSkillRecommendations: the /profile/career-path page needs a
  // read-only way to show a previously-generated result on load without
  // spending the mutation's weekly rate-limit budget on every visit.
  getCareerSuggestions: protectedProcedure.query(async ({ ctx }) => {
    const [member] = await ctx.db.select({ id: members.id, company: members.company }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
    if (!member) return { hasProfile: false as const, configured: isCareerAiConfigured(), suggestions: null, company: null };

    const [existing] = await ctx.db.select().from(careerSuggestions).where(eq(careerSuggestions.memberId, member.id)).limit(1);
    return { hasProfile: true as const, configured: isCareerAiConfigured(), suggestions: existing ?? null, company: member.company };
  }),

  // Public — the autocomplete's suggestion source. All ~100 seeded rows
  // come back in one query (no search param): small enough that
  // client-side filtering as the member types is simpler and snappier
  // than a debounced server search, and the brief's own task 4 describes
  // this as "autocomplete from skills table seed data," not a live
  // server-side search endpoint.
  listSkillsCatalog: publicProcedure.query(async ({ ctx }) => {
    return ctx.db.select({ id: skills.id, name: skills.name, slug: skills.slug, category: skills.category }).from(skills).orderBy(asc(skills.name));
  }),

  // Admin-only — role==='admin' enforced by adminProcedure itself (Phase 7
  // task 7). Unlike the public list, sees every member regardless of
  // showOnDirectory/isPubliclyVisible, and returns full rows (no
  // contact-hiding — an admin is always "authed" for this purpose).
  adminList: adminProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        search: z.string().trim().max(100).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const where = input.search
        ? or(ilike(members.name, `%${input.search}%`), ilike(members.email, `%${input.search}%`))
        : undefined;

      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select()
          .from(members)
          .where(where)
          .orderBy(desc(members.createdAt))
          .limit(ADMIN_PAGE_SIZE)
          .offset((input.page - 1) * ADMIN_PAGE_SIZE),
        ctx.db.select({ total: count() }).from(members).where(where),
      ]);

      const total = totalRows[0]?.total ?? 0;
      return {
        items: rows,
        page: input.page,
        pageSize: ADMIN_PAGE_SIZE,
        total,
        totalPages: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)),
      };
    }),

  // No adminCreate — members self-register via Phase 2 auth (Phase 7 task 4).
  adminUpdate: adminProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        name: z.string().trim().min(1).max(255).optional(),
        photo: z.string().trim().max(2000).nullable().optional(),
        email: z.string().trim().email().nullable().optional(),
        phone: z.string().trim().max(30).nullable().optional(),
        whatsapp: z.string().trim().max(30).nullable().optional(),
        occupation: z.string().trim().max(500).nullable().optional(),
        company: z.string().trim().max(500).nullable().optional(),
        uaeArea: z.enum(UAE_AREA_VALUES).nullable().optional(),
        keralaDistrict: z.string().trim().max(50).nullable().optional(),
        membershipType: z.enum(membershipTypeEnum.enumValues).optional(),
        membershipStatus: z.enum(membershipStatusEnum.enumValues).optional(),
        bio: z.string().trim().max(4000).nullable().optional(),
        isPubliclyVisible: z.boolean().optional(),
        showOnDirectory: z.boolean().optional(),
        isFeatured: z.boolean().optional(),
        isVerified: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...patch } = input;
      const [updated] = await ctx.db
        .update(members)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(members.id, id))
        .returning();

      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Member not found' });
      // Algolia Search Engine (BLOCKERS.md #248) — an admin can flip
      // isPubliclyVisible/showOnDirectory here directly, same
      // index-eligibility fields `indexMember` itself re-checks.
      void indexMember(updated.id);
      return updated;
    }),

  adminDelete: adminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [deleted] = await ctx.db
        .delete(members)
        .where(eq(members.id, input.id))
        .returning({ id: members.id });

      if (!deleted) throw new TRPCError({ code: 'NOT_FOUND', message: 'Member not found' });
      void deleteMemberFromIndex(input.id);
      return deleted;
    }),

  // Business Directory Phase 2.2 task 2's own literal "member.
  // bookService" — this app's real router is `members` (plural,
  // matching every existing `members.*` procedure), same reconciliation
  // as Business Directory Phase 1.2's "business.respondToReview". Never
  // trusts the client's slot boundary: re-derives the day's availability
  // window and re-validates the requested start time falls on a real
  // 30-minute grid line inside it, then relies on `service_bookings`'
  // own partial unique index (excluding `cancelled`) as the final,
  // race-proof guard against double-booking the exact same slot.
  bookService: protectedProcedure
    .input(
      z.object({
        serviceId: z.string().uuid(),
        bookingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
        startTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Use HH:MM (24-hour)'),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [me] = await ctx.db.select({ id: members.id, name: members.name, phone: members.phone }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
      if (!me) throw new TRPCError({ code: 'NOT_FOUND', message: 'No member profile found for this account' });
      const [me2] = await ctx.db.select({ email: user.email }).from(user).where(eq(user.id, ctx.userId)).limit(1);

      const [service] = await ctx.db
        .select({ id: services.id, isActive: services.isActive, name: services.name, businessId: services.businessId })
        .from(services)
        .where(eq(services.id, input.serviceId))
        .limit(1);
      if (!service || !service.isActive) throw new TRPCError({ code: 'NOT_FOUND', message: 'Service not found' });
      const [business] = await ctx.db.select({ name: businesses.name, area: businesses.area }).from(businesses).where(eq(businesses.id, service.businessId)).limit(1);

      const dayOfWeek = dayOfWeekFromDateString(input.bookingDate);
      const [availability] = await ctx.db
        .select()
        .from(serviceAvailability)
        .where(and(eq(serviceAvailability.serviceId, input.serviceId), eq(serviceAvailability.dayOfWeek, dayOfWeek)))
        .limit(1);
      if (!availability || !availability.isAvailable) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'This service is not available on that day' });
      }

      const requestedStart = timeToMinutes(input.startTime);
      const windowStart = timeToMinutes(availability.startTime);
      const windowEnd = timeToMinutes(availability.endTime);
      if (requestedStart < windowStart || requestedStart + SLOT_MINUTES > windowEnd || (requestedStart - windowStart) % SLOT_MINUTES !== 0) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: "That time is outside this service's available hours" });
      }

      const startTimeFormatted = minutesToTime(requestedStart);
      const endTimeFormatted = minutesToTime(requestedStart + SLOT_MINUTES);

      // Confirmation-number collisions are astronomically unlikely
      // (36^8 combinations) — retried a few times regardless, same
      // "don't just hope, handle the race" posture as `claimHandle`.
      // After 3 attempts the far more likely real cause is the slot
      // itself being taken, so that's the error surfaced.
      let created: typeof serviceBookings.$inferSelect | undefined;
      for (let attempt = 0; attempt < 3 && !created; attempt++) {
        try {
          [created] = await ctx.db
            .insert(serviceBookings)
            .values({
              serviceId: input.serviceId,
              memberId: me.id,
              bookingDate: input.bookingDate,
              startTime: startTimeFormatted,
              endTime: endTimeFormatted,
              bookingConfirmationNumber: generateConfirmationNumber(),
            })
            .returning();
        } catch (err) {
          if (getPgErrorCode(err) !== UNIQUE_VIOLATION) throw err;
          if (attempt === 2) {
            throw new TRPCError({ code: 'CONFLICT', message: 'That slot was just booked by someone else — please pick another.' });
          }
        }
      }
      if (!created) throw new TRPCError({ code: 'CONFLICT', message: 'That slot was just booked by someone else — please pick another.' });

      await scheduleBookingReminders(created.id, created.bookingDate, created.startTime);

      // Task 3 — "when member books, send WhatsApp/email with booking
      // details." WhatsApp-preferred (real phone on file + configured),
      // email fallback — same posture as every other notification path
      // in this app.
      if (me2 && business) {
        const bodyHtml = `<p>Hi ${me.name}, your booking for <strong>${service.name}</strong> at ${business.name} on ${created.bookingDate} at ${startTimeFormatted.slice(0, 5)} is reserved and awaiting the business's confirmation. Confirmation #${created.bookingConfirmationNumber}.</p>`;
        const event = {
          title: `${service.name} at ${business.name}`,
          description: `Confirmation #${created.bookingConfirmationNumber}`,
          location: business.area ?? business.name,
          start: new Date(`${created.bookingDate}T${startTimeFormatted}+04:00`),
          end: new Date(`${created.bookingDate}T${endTimeFormatted}+04:00`),
        };
        const calendarHtml = `<p><a href="${buildGoogleCalendarUrl(event)}">Add to Google Calendar</a> &middot; <a href="data:text/calendar;charset=utf-8,${encodeURIComponent(buildIcsContent(event, created.id))}">Download .ics</a></p>`;

        let delivered = false;
        if (me.phone && isWhatsAppConfigured()) {
          const plain = bodyHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
          delivered = (await sendWhatsApp(me.phone, plain)) !== null;
        }
        if (!delivered) {
          await sendEmail({ to: me2.email, subject: `Booking received — ${service.name}`, html: `${bodyHtml}${calendarHtml}` });
        }
      }

      return created;
    }),

  // Profile Enhancement Phase 1.5 task 3 — the brief names this
  // "member.getEngagementMetrics" (singular router), but no such router
  // exists anywhere in this app — every self-service member procedure
  // lives on this one (`members`, plural), same place
  // getOwnProfile/addSkill/getProfileSkills etc. already live. Added
  // here rather than creating a second, near-duplicate router for one
  // procedure. Same `member_id` → `ctx.userId` reconciliation as every
  // self-service procedure in profile.ts. See BLOCKERS.md.
  getEngagementMetrics: protectedProcedure.query(async ({ ctx }) => {
    const [memberRow] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
    if (!memberRow) return { hasProfile: false as const };

    const result = await computeAndPersistEngagementMetrics(ctx.db, memberRow.id);
    if (!result) return { hasProfile: false as const };

    return { hasProfile: true as const, ...result };
  }),

  // Profile Enhancement Phase 2.1 task 4 — persists the URL/thumbnail
  // this app's dedicated raw-multipart route (POST /api/members/
  // upload-video-intro) already uploaded, same two-step
  // upload-then-persist flow Business Directory Phase 6.3's
  // uploadVideo established (task 4's own "tRPC: member.uploadVideoIntro"
  // covers this persist step — the video BYTES themselves go through
  // that dedicated route, not base64 through this mutation, for the
  // same size reasons documented on that route). Same create-on-save
  // upsert as updateOwnProfile/addSkill (targets the userId unique
  // constraint) since a member might reach this before ever saving the
  // rest of their profile.
  uploadVideoIntro: protectedProcedure
    .input(
      z.object({
        videoUrl: z.string().trim().min(1).max(2000),
        videoThumbnailUrl: z.string().trim().min(1).max(2000).optional(),
        durationSeconds: z.number().int().min(1).max(60),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [existing] = await ctx.db.select({ videoIntroUrl: members.videoIntroUrl, videoIntroThumbnailUrl: members.videoIntroThumbnailUrl }).from(members).where(eq(members.userId, ctx.userId)).limit(1);

      await assertMyUpload(ctx.userId, input.videoUrl, existing?.videoIntroUrl);
      await assertMyUpload(ctx.userId, input.videoThumbnailUrl, existing?.videoIntroThumbnailUrl);
      const patch = {
        videoIntroUrl: input.videoUrl,
        videoIntroThumbnailUrl: input.videoThumbnailUrl ?? null,
        videoIntroDurationSeconds: input.durationSeconds,
      };

      const [result] = await ctx.db
        .insert(members)
        .values({ userId: ctx.userId, name: ctx.session.user.name, ...patch })
        .onConflictDoUpdate({ target: members.userId, set: { ...patch, updatedAt: new Date() } })
        .returning();

      // Replacing an existing video — clean up the old files now that the
      // new ones are safely persisted, same ordering as updateOwnProfile's
      // own photo-replace cleanup.
      if (existing?.videoIntroUrl && existing.videoIntroUrl !== input.videoUrl) await deleteStoredFile(existing.videoIntroUrl, 'members/videos/');
      if (existing?.videoIntroThumbnailUrl && existing.videoIntroThumbnailUrl !== input.videoThumbnailUrl) await deleteStoredFile(existing.videoIntroThumbnailUrl, 'members/videos/');

      return result;
    }),

  deleteVideoIntro: protectedProcedure.mutation(async ({ ctx }) => {
    const [existing] = await ctx.db.select({ id: members.id, videoIntroUrl: members.videoIntroUrl, videoIntroThumbnailUrl: members.videoIntroThumbnailUrl }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
    if (!existing) throw new TRPCError({ code: 'NOT_FOUND', message: 'Complete your profile first.' });

    await ctx.db
      .update(members)
      .set({ videoIntroUrl: null, videoIntroThumbnailUrl: null, videoIntroDurationSeconds: null, updatedAt: new Date() })
      .where(eq(members.id, existing.id));

    if (existing.videoIntroUrl) await deleteStoredFile(existing.videoIntroUrl, 'members/videos/');
    if (existing.videoIntroThumbnailUrl) await deleteStoredFile(existing.videoIntroThumbnailUrl, 'members/videos/');

    return { id: existing.id };
  }),

  // Advanced Security Phase 4, re-prompted — Feature 2. Claude cannot
  // actually browse the LinkedIn URL itself (no tool access in this raw-
  // fetch integration, same posture as every other AI lib in this app) —
  // see src/lib/ai/linkedin-import.ts's own comment for the disclosed
  // "suggestions based on current profile data, not a real scrape" gap.
  importFromLinkedIn: protectedProcedure
    .input(z.object({ linkedinUrl: z.string().trim().url() }))
    .mutation(async ({ ctx, input }) => {
      if (!/^https?:\/\/([a-z]{2,3}\.)?linkedin\.com\/(in|company)\//i.test(input.linkedinUrl)) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Enter a linkedin.com/in/... or linkedin.com/company/... URL.' });
      }

      const [member] = await ctx.db
        .insert(members)
        .values({ userId: ctx.userId, name: ctx.session.user.name })
        .onConflictDoUpdate({ target: members.userId, set: { updatedAt: new Date() } })
        .returning({ id: members.id });

      // Task's own "3 imports per day per member."
      const rateLimit = await checkRateLimit(`linkedin-import:member:${member.id}`, 3, 24 * 60 * 60);
      if (!rateLimit.allowed) {
        throw new TRPCError({ code: 'TOO_MANY_REQUESTS', message: `You can only run 3 LinkedIn imports per day. Try again in ${formatRetryAfter(rateLimit.retryAfterSeconds)}.` });
      }

      if (!isImportAiConfigured()) {
        throw new TRPCError({ code: 'PRECONDITION_FAILED', message: "LinkedIn import isn't available yet — this feature needs an Anthropic API key that hasn't been configured." });
      }

      const [memberRow] = await ctx.db
        .select({ occupation: members.occupation, company: members.company, professionalSummary: members.professionalSummary })
        .from(members)
        .where(eq(members.id, member.id))
        .limit(1);
      const skillRows = await ctx.db.select({ name: skills.name }).from(memberSkills).innerJoin(skills, eq(memberSkills.skillId, skills.id)).where(eq(memberSkills.memberId, member.id));

      const suggestions = await generateLinkedInImportSuggestions({
        linkedinUrl: input.linkedinUrl,
        occupation: memberRow?.occupation ?? null,
        company: memberRow?.company ?? null,
        professionalSummary: memberRow?.professionalSummary ?? null,
        skillNames: skillRows.map((r) => r.name),
      });

      const [row] = await ctx.db
        .insert(profileImports)
        .values({
          memberId: member.id,
          platform: 'LinkedIn',
          importUrl: input.linkedinUrl,
          importedData: suggestions,
          status: suggestions ? 'completed' : 'failed',
        })
        .onConflictDoUpdate({
          target: [profileImports.memberId, profileImports.platform],
          set: { importUrl: input.linkedinUrl, importedData: suggestions, status: suggestions ? 'completed' : 'failed', createdAt: new Date() },
        })
        .returning();

      if (!suggestions) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Could not generate import suggestions right now.' });

      return { id: row.id, status: row.status, suggestions };
    }),

  // Unbriefed but necessary — /profile/import needs a way to re-show a
  // previously-generated result on load without spending the daily
  // rate-limit budget, same "read-only companion query" pattern as
  // getCareerSuggestions/getProfileOptimizationSuggestions.
  getImportSuggestions: protectedProcedure.input(z.object({ importId: z.string().uuid() })).query(async ({ ctx, input }) => {
    const [member] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
    if (!member) throw new TRPCError({ code: 'NOT_FOUND', message: 'Complete your profile first.' });

    const [row] = await ctx.db.select().from(profileImports).where(and(eq(profileImports.id, input.importId), eq(profileImports.memberId, member.id))).limit(1);
    if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Import not found' });

    return { data: row.importedData, createdAt: row.createdAt };
  }),

  applyImportSuggestion: protectedProcedure
    .input(
      z.object({
        importId: z.string().uuid(),
        field: z.enum(['summary', 'skills', 'timeline']),
        value: z.union([z.string(), z.array(z.string()), z.object({ title: z.string(), company: z.string().optional(), description: z.string().optional() })]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [member] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
      if (!member) throw new TRPCError({ code: 'NOT_FOUND', message: 'Complete your profile first.' });

      const [importRow] = await ctx.db.select({ id: profileImports.id }).from(profileImports).where(and(eq(profileImports.id, input.importId), eq(profileImports.memberId, member.id))).limit(1);
      if (!importRow) throw new TRPCError({ code: 'NOT_FOUND', message: 'Import not found' });

      if (input.field === 'summary') {
        if (typeof input.value !== 'string') throw new TRPCError({ code: 'BAD_REQUEST', message: 'summary requires a string value' });
        await ctx.db.update(members).set({ professionalSummary: input.value, updatedAt: new Date() }).where(eq(members.id, member.id));
      } else if (input.field === 'skills') {
        if (!Array.isArray(input.value)) throw new TRPCError({ code: 'BAD_REQUEST', message: 'skills requires an array of names' });
        for (const name of input.value as string[]) {
          const slug = slugify(name);
          if (!slug) continue;
          const [insertedSkill] = await ctx.db.insert(skills).values({ name: name.trim(), slug }).onConflictDoNothing({ target: skills.slug }).returning();
          const skill = insertedSkill ?? (await ctx.db.select().from(skills).where(eq(skills.slug, slug)).limit(1))[0];
          if (!skill) continue;
          await ctx.db.insert(memberSkills).values({ memberId: member.id, skillId: skill.id }).onConflictDoNothing({ target: [memberSkills.memberId, memberSkills.skillId] });
        }
      } else {
        const timelineValue = input.value as { title: string; company?: string; description?: string };
        if (!timelineValue?.title) throw new TRPCError({ code: 'BAD_REQUEST', message: 'timeline requires at least a title' });
        // Task's own suggestion shape (title/company/description) has no
        // dates/type — defaults to 'job'/today/ongoing, same "reasonable
        // default for AI-suggested data with no literal date" posture as
        // every other AI-suggestion-apply path in this app.
        await ctx.db.insert(careerTimeline).values({
          memberId: member.id,
          title: timelineValue.title,
          company: timelineValue.company ?? null,
          description: timelineValue.description ?? null,
          startDate: new Date().toISOString().slice(0, 10),
          isCurrent: true,
          type: 'job',
        });
      }

      await recomputeTrustScore(ctx.db, member.id, { bumpEngagement: true });
      return { success: true };
    }),

  // Advanced Security Phase 4, re-prompted — Feature 3.
  requestReference: protectedProcedure
    .input(z.object({ refereeEmail: z.string().trim().email(), refereeName: z.string().trim().max(255).optional() }))
    .mutation(async ({ ctx, input }) => {
      const [member] = await ctx.db
        .insert(members)
        .values({ userId: ctx.userId, name: ctx.session.user.name })
        .onConflictDoUpdate({ target: members.userId, set: { updatedAt: new Date() } })
        .returning({ id: members.id, name: members.name });

      const token = randomBytes(16).toString('hex');
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

      // Upsert on the (member, referee) unique pair — task's own literal
      // constraint would otherwise permanently block a member from ever
      // re-requesting from the same referee after a revoke/expiry;
      // upserting resets a stale row to a fresh pending request instead
      // of leaving that a dead end.
      const [row] = await ctx.db
        .insert(referenceRequests)
        .values({ memberId: member.id, refereeEmail: input.refereeEmail, refereeName: input.refereeName ?? null, token, expiresAt })
        .onConflictDoUpdate({
          target: [referenceRequests.memberId, referenceRequests.refereeEmail],
          set: { refereeName: input.refereeName ?? null, status: 'pending', token, submittedAt: null, referenceText: null, rating: null, createdAt: now, expiresAt },
        })
        .returning();

      let emailSent = false;
      if (isEmailConfigured()) {
        const url = `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://abudhabimalayalees.com'}/reference/${row.token}`;
        await sendEmail({
          to: input.refereeEmail,
          subject: `${member.name} is requesting a professional reference`,
          html: `<p>${member.name} has asked you to write them a short professional reference on Abudhabi Malayalees.</p><p><a href="${url}">Write a reference &rarr;</a></p>`,
        });
        emailSent = true;
      }

      return { id: row.id, status: row.status, emailSent };
    }),

  getMyReferences: protectedProcedure.query(async ({ ctx }) => {
    const [member] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
    if (!member) return { submitted: [], pending: [] };

    const rows = await ctx.db.select().from(referenceRequests).where(eq(referenceRequests.memberId, member.id)).orderBy(desc(referenceRequests.createdAt));

    const now = Date.now();
    return {
      submitted: rows
        .filter((r) => r.status === 'submitted')
        .map((r) => ({ id: r.id, refereeName: r.refereeName, referenceText: r.referenceText, rating: r.rating ? Number(r.rating) : null, submittedAt: r.submittedAt })),
      pending: rows
        .filter((r) => r.status === 'pending')
        .map((r) => ({ id: r.id, refereeEmail: r.refereeEmail, requestedAt: r.createdAt, expiresInDays: Math.max(0, Math.ceil((r.expiresAt.getTime() - now) / 86_400_000)) })),
    };
  }),

  revokeReferenceRequest: protectedProcedure
    .input(z.object({ requestId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [member] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
      if (!member) throw new TRPCError({ code: 'NOT_FOUND', message: 'Complete your profile first.' });

      const [row] = await ctx.db
        .update(referenceRequests)
        .set({ status: 'expired', token: randomBytes(16).toString('hex') })
        .where(and(eq(referenceRequests.id, input.requestId), eq(referenceRequests.memberId, member.id), eq(referenceRequests.status, 'pending')))
        .returning();
      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'No pending request found to cancel' });

      if (isEmailConfigured()) {
        await sendEmail({
          to: row.refereeEmail,
          subject: 'A reference request has been cancelled',
          html: `<p>The reference request you received has been cancelled by the member — no action is needed.</p>`,
        });
      }

      return { success: true };
    }),

  // Advanced Security Phase 4, re-prompted — Feature 4.
  getTrustScore: ownMemberProcedure.input(z.object({ memberId: z.string().uuid() })).query(async ({ ctx, input }) => {
    const [row] = await ctx.db.select().from(profileTrustScores).where(eq(profileTrustScores.memberId, input.memberId)).limit(1);
    if (!row) return { score: 0, tier: tierForScore(0), breakdown: null, lastUpdated: null };
    return {
      score: row.finalScore,
      tier: row.tier,
      breakdown: {
        verification: row.verificationLevelBonus,
        endorsements: row.endorsementBonus,
        references: row.referenceBonus,
        activity: row.activityBonus,
        engagement: row.engagementBonus,
        total: row.finalScore,
      },
      lastUpdated: row.lastUpdated,
    };
  }),

  // `timeframe` is accepted (task's own literal input) but every window
  // sorts the same live `final_score` snapshot — this table has no
  // historical/point-in-time snapshot, only "current standing" (same
  // "one row per member, overwritten" shape as career_suggestions), so
  // there's no real week/month/year-old score to diff against for a
  // genuine growth arrow. `growth` is disclosed as always 'steady'
  // rather than fabricated. See BLOCKERS.md.
  getTrustLeaderboard: publicProcedure
    .input(z.object({ timeframe: z.enum(['week', 'month', 'year']).default('month'), limit: z.number().int().min(1).max(100).default(100) }))
    .query(async ({ ctx, input }) => {
      const rows = await ctx.db
        .select({ memberId: profileTrustScores.memberId, memberName: members.name, score: profileTrustScores.finalScore, tier: profileTrustScores.tier })
        .from(profileTrustScores)
        .innerJoin(members, eq(members.id, profileTrustScores.memberId))
        .where(publicMemberWhere)
        .orderBy(desc(profileTrustScores.finalScore))
        .limit(input.limit);

      return {
        leaderboard: rows.map((r, i) => ({ rank: i + 1, memberId: r.memberId, memberName: r.memberName, score: r.score, tier: r.tier, growth: 'steady' as const })),
      };
    }),

  // ---------------------------------------------------------------
  // Engagement Phase 5, re-prompted — Feature 1 (Profile Analytics).
  // ---------------------------------------------------------------
  getProfileViews: protectedProcedure
    .input(z.object({ days: z.union([z.literal(7), z.literal(30), z.literal(90)]).default(30), limit: z.number().int().min(1).max(100).default(20), offset: z.number().int().min(0).default(0) }))
    .query(async ({ ctx, input }) => {
      const [member] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
      if (!member) return { views: [], total: 0, chartData: [] };

      const since = new Date(Date.now() - input.days * 24 * 60 * 60 * 1000);
      const where = and(eq(profileViews.viewedMemberId, member.id), gte(profileViews.viewedAt, since));

      const [rows, [{ total }]] = await Promise.all([
        ctx.db
          .select({
            id: profileViews.id,
            viewedAt: profileViews.viewedAt,
          })
          .from(profileViews)
          .where(where)
          .orderBy(desc(profileViews.viewedAt))
          .limit(input.limit)
          .offset(input.offset),
        ctx.db.select({ total: count() }).from(profileViews).where(where),
      ]);

      // Task's own "GROUP BY DATE(viewed_at)" — 30 data points regardless
      // of `days` (task's own literal "for line chart (30 data points)"),
      // zero-filled so the chart has no gaps for a day with no views.
      // Uses the query builder (not a raw `ctx.db.execute` template) so
      // `since` binds as a real parameter the same way `gte()` above
      // does — a raw `.execute()` call interpolating a JS `Date`
      // directly hits a real postgres-js binding bug (`ERR_INVALID_ARG_
      // TYPE`, confirmed live during this phase's own verification), not
      // just a style preference. See BLOCKERS.md.
      const dayExpr = sql<string>`date(${profileViews.viewedAt})`;
      const chartRows = await ctx.db
        .select({ day: dayExpr, total: count() })
        .from(profileViews)
        .where(and(eq(profileViews.viewedMemberId, member.id), gte(profileViews.viewedAt, since)))
        .groupBy(dayExpr)
        .orderBy(dayExpr);
      const countsByDay = new Map(chartRows.map((r) => [r.day, r.total]));
      const chartData: { date: string; count: number }[] = [];
      for (let i = 29; i >= 0; i--) {
        const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
        const key = d.toISOString().slice(0, 10);
        chartData.push({ date: key, count: countsByDay.get(key) ?? 0 });
      }

      return {
        views: rows, // when, not who: other members are visible to admins only
        total,
        chartData,
      };
    }),

  getProfileAnalytics: protectedProcedure
    .input(z.object({ days: z.union([z.literal(7), z.literal(30), z.literal(90)]).default(30) }))
    .query(async ({ ctx, input }) => {
      const [member] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
      if (!member) return { totalViews: 0, uniqueViewers: 0, avgViewsPerDay: 0, topVisitorOccupations: [] };

      const since = new Date(Date.now() - input.days * 24 * 60 * 60 * 1000);
      const where = and(eq(profileViews.viewedMemberId, member.id), gte(profileViews.viewedAt, since));

      const [[{ total }], occupationRows] = await Promise.all([
        ctx.db.select({ total: count() }).from(profileViews).where(where),
        ctx.db
          .select({ occupation: profileViews.viewerOccupation, total: count() })
          .from(profileViews)
          .where(and(where, sql`${profileViews.viewerOccupation} is not null`))
          .groupBy(profileViews.viewerOccupation)
          .orderBy(desc(count()))
          .limit(10),
      ]);

      // Same "query builder, not a raw .execute() template" fix as
      // getProfileViews' own chart query right above — a raw template
      // interpolating `since` (a JS Date) hits a real postgres-js
      // binding bug.
      const [{ total: uniqueViewers }] = await ctx.db
        // `::int`, not bare `count(distinct ...)` — Postgres `count()`
        // is `bigint`, which postgres-js hands back as a JS string
        // without an explicit cast (confirmed live during this phase's
        // verification), not the `number` this procedure's return type
        // promises.
        .select({ total: sql<number>`count(distinct ${profileViews.viewerMemberId})::int` })
        .from(profileViews)
        .where(and(where, sql`${profileViews.viewerMemberId} is not null`));

      return {
        totalViews: total,
        uniqueViewers,
        avgViewsPerDay: Math.round((total / input.days) * 10) / 10,
        topVisitorOccupations: occupationRows.map((r) => ({ occupation: r.occupation!, count: r.total })),
      };
    }),

  // ECharts dashboards brief's "My Endorsements Trend"/"Skills Breakdown"
  // (bar + radar) — real endorsement counts per skill for the current
  // member, from the existing `skill_endorsements` table (Engagement
  // Phase 5). Soft-deleted (revoked) endorsements are excluded, same
  // "deletedAt IS NULL" convention that table's own unique index uses.
  // Top 10, not the full catalog — a radar with more than ~10 axes is
  // unreadable regardless of the underlying data.
  getSkillEndorsementBreakdown: protectedProcedure.query(async ({ ctx }) => {
    const [member] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
    if (!member) return [];

    const rows = await ctx.db
      .select({ skill: skillEndorsements.skill, total: count() })
      .from(skillEndorsements)
      .where(and(eq(skillEndorsements.endorsedMemberId, member.id), sql`${skillEndorsements.deletedAt} is null`))
      .groupBy(skillEndorsements.skill)
      .orderBy(desc(count()))
      .limit(10);

    return rows.map((r) => ({ skill: r.skill, count: r.total }));
  }),

  exportProfileViewsCSV: protectedProcedure
    .input(z.object({ days: z.union([z.literal(7), z.literal(30), z.literal(90)]).default(30) }))
    .query(async ({ ctx, input }) => {
      const [member] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
      if (!member) return { csv: 'Date,Viewed At\n' };

      const since = new Date(Date.now() - input.days * 24 * 60 * 60 * 1000);
      const rows = await ctx.db
        .select({ viewedAt: profileViews.viewedAt })
        .from(profileViews)
        .where(and(eq(profileViews.viewedMemberId, member.id), gte(profileViews.viewedAt, since)))
        .orderBy(desc(profileViews.viewedAt));

      const escapeCsv = (v: string) => escapeCsvCell(v, { quoteAll: true });
      const lines = ['Date,Viewed At'];
      for (const r of rows) {
        lines.push([escapeCsv(r.viewedAt.toISOString().slice(0, 10)), escapeCsv(r.viewedAt.toISOString())].join(','));
      }
      return { csv: lines.join('\n') };
    }),

  // ---------------------------------------------------------------
  // Engagement Phase 5, re-prompted — Feature 2 (Skill Endorsements).
  // ---------------------------------------------------------------
  endorseSkill: protectedProcedure
    .input(z.object({ endorsedMemberId: z.string().uuid(), skill: z.string().trim().min(1).max(255) }))
    .mutation(async ({ ctx, input }) => {
      const [endorser] = await ctx.db.select({ id: members.id, name: members.name }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
      if (!endorser) throw new TRPCError({ code: 'NOT_FOUND', message: 'Complete your profile before endorsing others.' });
      if (endorser.id === input.endorsedMemberId) throw new TRPCError({ code: 'BAD_REQUEST', message: "You can't endorse your own skill." });

      const [hasSkill] = await ctx.db
        .select({ id: memberSkills.id })
        .from(memberSkills)
        .innerJoin(skills, eq(memberSkills.skillId, skills.id))
        .where(and(eq(memberSkills.memberId, input.endorsedMemberId), eq(skills.name, input.skill)))
        .limit(1);
      if (!hasSkill) throw new TRPCError({ code: 'BAD_REQUEST', message: 'This member has not listed that skill.' });

      const [existing] = await ctx.db
        .select({ id: skillEndorsements.id, deletedAt: skillEndorsements.deletedAt })
        .from(skillEndorsements)
        .where(and(eq(skillEndorsements.endorserMemberId, endorser.id), eq(skillEndorsements.endorsedMemberId, input.endorsedMemberId), eq(skillEndorsements.skill, input.skill)))
        .limit(1);

      if (existing && !existing.deletedAt) {
        return { success: false, message: 'Already endorsed' };
      }

      if (existing) {
        await ctx.db.update(skillEndorsements).set({ deletedAt: null }).where(eq(skillEndorsements.id, existing.id));
      } else {
        await ctx.db.insert(skillEndorsements).values({ endorserMemberId: endorser.id, endorsedMemberId: input.endorsedMemberId, skill: input.skill });
      }

      await sendNotification(ctx.db, {
        memberId: input.endorsedMemberId,
        type: 'endorsement',
        actorId: endorser.id,
        actorName: endorser.name,
        title: `${endorser.name} endorsed your skill: ${input.skill}`,
        link: `/directory/${input.endorsedMemberId}`,
      });
      await checkFirstEndorsementAchievement(ctx.db, input.endorsedMemberId);

      return { success: true, message: 'Endorsed' };
    }),

  revokeEndorsement: protectedProcedure
    .input(z.object({ skill: z.string().trim().min(1).max(255), endorsedMemberId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [endorser] = await ctx.db.select({ id: members.id, name: members.name }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
      if (!endorser) throw new TRPCError({ code: 'NOT_FOUND', message: 'Complete your profile first.' });

      const [updated] = await ctx.db
        .update(skillEndorsements)
        .set({ deletedAt: new Date() })
        .where(
          and(
            eq(skillEndorsements.endorserMemberId, endorser.id),
            eq(skillEndorsements.endorsedMemberId, input.endorsedMemberId),
            eq(skillEndorsements.skill, input.skill),
            sql`${skillEndorsements.deletedAt} is null`
          )
        )
        .returning({ id: skillEndorsements.id });
      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'No active endorsement found to remove.' });

      await sendNotification(ctx.db, {
        memberId: input.endorsedMemberId,
        type: 'endorsement',
        actorId: endorser.id,
        actorName: endorser.name,
        title: `${endorser.name} removed endorsement: ${input.skill}`,
        link: `/directory/${input.endorsedMemberId}`,
      });

      return { success: true };
    }),

  getSkillEndorsements: ownMemberProcedure.input(z.object({ memberId: z.string().uuid() })).query(async ({ ctx, input }) => {
    const rows = await ctx.db
      .select({
        skill: skillEndorsements.skill,
        endorserId: skillEndorsements.endorserMemberId,
        endorserName: members.name,
        endorserPhoto: members.photo,
      })
      .from(skillEndorsements)
      .innerJoin(members, eq(members.id, skillEndorsements.endorserMemberId))
      .where(and(eq(skillEndorsements.endorsedMemberId, input.memberId), sql`${skillEndorsements.deletedAt} is null`))
      .orderBy(desc(skillEndorsements.createdAt));

    const bySkill = new Map<string, { name: string; photo: string | null; link: string }[]>();
    for (const r of rows) {
      if (!bySkill.has(r.skill)) bySkill.set(r.skill, []);
      bySkill.get(r.skill)!.push({ name: r.endorserName, photo: r.endorserPhoto, link: `/directory/${r.endorserId}` });
    }

    // Task's own "show count + avatars of top 3 endorsers" is a UI
    // concern (the client slices to 3 for the avatar stack) — the full
    // list is also needed for the endorsement detail modal's own "list
    // of endorsers" (task's own separate spec for that modal), so it's
    // not truncated here.
    const endorsedSkills = [...bySkill.entries()]
      .map(([skill, endorsers]) => ({ skill, endorserCount: endorsers.length, endorsers }))
      .sort((a, b) => b.endorserCount - a.endorserCount);

    return { endorsedSkills };
  }),

  // Task's own literal 4th procedure — "endorsers who endorsed current
  // user's skills," i.e. every endorsement this member has RECEIVED,
  // flattened (not grouped by skill like getSkillEndorsements above,
  // which serves the profile-page display; this one is closer to an
  // activity feed of who's endorsed you).
  getMemberEndorsements: protectedProcedure.query(async ({ ctx }) => {
    const [member] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
    if (!member) return { endorsements: [] };

    const rows = await ctx.db
      .select({ skill: skillEndorsements.skill, endorserId: skillEndorsements.endorserMemberId, endorserName: members.name, endorserPhoto: members.photo, createdAt: skillEndorsements.createdAt })
      .from(skillEndorsements)
      .innerJoin(members, eq(members.id, skillEndorsements.endorserMemberId))
      .where(and(eq(skillEndorsements.endorsedMemberId, member.id), sql`${skillEndorsements.deletedAt} is null`))
      .orderBy(desc(skillEndorsements.createdAt));

    return { endorsements: rows.map((r) => ({ ...r, endorserLink: `/directory/${r.endorserId}` })) };
  }),

  // ---------------------------------------------------------------
  // Engagement Phase 5, re-prompted — Feature 3 (Achievements).
  // ---------------------------------------------------------------
  getAchievements: ownMemberProcedure.input(z.object({ memberId: z.string().uuid().optional() })).query(async ({ ctx, input }) => {
    let memberId = input.memberId;
    if (!memberId) {
      if (!ctx.userId) return { achievements: [] };
      const [member] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
      if (!member) return { achievements: [] };
      memberId = member.id;
    }

    const rows = await ctx.db
      .select({ title: achievementMilestones.title, description: achievementMilestones.description, icon: achievementMilestones.icon, date: achievementMilestones.achievementDate, type: achievementMilestones.type })
      .from(achievementMilestones)
      .where(eq(achievementMilestones.memberId, memberId))
      .orderBy(desc(achievementMilestones.achievementDate));

    return { achievements: rows };
  }),

  getAchievementCount: ownMemberProcedure.input(z.object({ memberId: z.string().uuid().optional() })).query(async ({ ctx, input }) => {
    let memberId = input.memberId;
    if (!memberId) {
      if (!ctx.userId) return { total: 0 };
      const [member] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
      if (!member) return { total: 0 };
      memberId = member.id;
    }
    const [{ total }] = await ctx.db.select({ total: count() }).from(achievementMilestones).where(eq(achievementMilestones.memberId, memberId));
    return { total };
  }),
});
