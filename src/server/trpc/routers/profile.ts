import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { sql, and, asc, desc, count, eq, gt, inArray, isNull, or } from 'drizzle-orm';
import { createTRPCRouter, ownMemberProcedure, protectedProcedure } from '@/server/trpc/trpc';
import type { db as Db } from '@/server/db';
import { verificationBadges, user, account, userComplianceStatus, members, businesses, socialLinks, memberSkills, userPreferences, profileAiSuggestions, type ProfileSuggestion, personalityProfiles, careerTimeline, badges, memberBadges } from '@/server/db/schema';
import { BADGE_TYPE_VALUES, SOCIAL_PLATFORM_VALUES, LOCALE_VALUES, CAREER_LEVEL_VALUES, TIMELINE_ENTRY_TYPE_VALUES } from '@/server/db/schema/enums';
import { uploadBuffer, deleteStoredFile } from '@/lib/storage';
import { validateSocialUrl } from '@/lib/social-links';
import { redis } from '@/lib/redis';
import { computeCompletenessScore, buildCompletenessBreakdown, MAX_ACHIEVABLE_COMPLETENESS } from '@/lib/profile-completeness';
import { computeBusinessCompletenessScore, buildBusinessCompletenessBreakdown, MAX_ACHIEVABLE_BUSINESS_COMPLETENESS } from '@/lib/business-completeness';
import { isAiConfigured, generateProfileSuggestions, buildProfileSnapshot } from '@/lib/ai/profile-optimizer';
import { generateProfileSummary } from '@/lib/ai/profile-summary';
import { enforceAiRateLimit } from '@/lib/ai-rate-limit';
import { computeSkillRecommendations } from '@/lib/skill-recommendations';
import { calculateAndLogProfileStrength } from '@/lib/profile-strength';
import { exportProfile, EXPORT_FORMAT_VALUES } from '@/lib/profile-export';
import { checkRateLimit, formatRetryAfter } from '@/lib/rate-limit';
import { sendProfileStrengthMilestoneEmail } from '@/server/jobs/email-campaigns';
import { QUIZ_QUESTIONS } from '@/lib/personality/questions';
import { scoreQuiz, validateQuizAnswers } from '@/lib/personality/scoring';
import { checkAndAwardBadges, getBadgeProgress } from '@/lib/badges/award-engine';
import { recomputeAllProfileEmbeddings } from '@/lib/profile-embeddings/recompute';

// Registration Phase 4.1 task 4's precedence: email/phone/linkedin are
// "auto-granted on verification" — there's no dedicated event/webhook to
// hook for that (Better Auth owns email-otp/phone-number verification
// internally, and this app never added its own hook for either), so this
// computes the 3 auto badges lazily against their real source of truth
// (`user.emailVerified`/`user.phoneNumberVerified`/an `account` row with
// `providerId: 'linkedin'`) the moment anyone asks for a user's badges,
// backfilling a real `verification_badges` row the first time each is
// observed true. `verifiedAt` on an auto badge therefore means "the
// first time this system checked and found it true," not the literal
// historical moment verification happened — no earlier timestamp exists
// anywhere in this schema to backfill from. See BLOCKERS.md.
async function ensureAutoBadges(db: typeof Db, userId: string) {
  const [userRow] = await db
    .select({ emailVerified: user.emailVerified, phoneNumberVerified: user.phoneNumberVerified })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);
  if (!userRow) return;

  const [linkedinAccount] = await db
    .select({ id: account.id })
    .from(account)
    .where(and(eq(account.userId, userId), eq(account.providerId, 'linkedin')))
    .limit(1);

  const toEnsure: (typeof BADGE_TYPE_VALUES)[number][] = [];
  if (userRow.emailVerified) toEnsure.push('email');
  if (userRow.phoneNumberVerified) toEnsure.push('phone');
  if (linkedinAccount) toEnsure.push('linkedin');
  if (toEnsure.length === 0) return;

  await Promise.all(
    toEnsure.map((badgeType) =>
      db
        .insert(verificationBadges)
        .values({ userId, badgeType, verifiedByMethod: 'auto' })
        .onConflictDoNothing({
          target: [verificationBadges.userId, verificationBadges.badgeType],
          where: sql`${verificationBadges.userId} IS NOT NULL`,
        })
    )
  );
}

// Task 3's "if badge exists and not expired" — expiresAt is nullable
// (most badges never expire), so a row counts as active whenever
// expiresAt is null OR still in the future.
const notExpired = or(isNull(verificationBadges.expiresAt), gt(verificationBadges.expiresAt, new Date()));

// Registration Phase 6.2 — cover images span both a member's own profile
// and any business they own, same "target" union shape as vault.ts's
// uploadDocument (Phase 4.4) — deliberately not shared/imported from
// there, matching this codebase's existing precedent of small
// ownership-check helpers living locally in whichever router uses them
// (vault.ts's own helpers aren't exported either).
const MAX_COVER_UPLOAD_BYTES = 10 * 1024 * 1024;

// Profile Enhancement Phase 1.1 — matches the BullMQ job's own weekly
// cadence (see profile-ai-suggestions-worker.ts): a cached row younger
// than this is served as-is rather than spending another live Claude
// Haiku call on every dashboard/profile visit in between.
const SUGGESTIONS_STALE_MS = 7 * 24 * 60 * 60 * 1000;
const COVER_MIME_TO_EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png' };

const coverTargetInput = z.union([
  z.object({ target: z.literal('member') }),
  z.object({ target: z.literal('business'), businessId: z.string().uuid() }),
]);

async function resolveOwnMemberId(db: typeof Db, userId: string): Promise<string> {
  const [row] = await db.select({ id: members.id }).from(members).where(eq(members.userId, userId)).limit(1);
  if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Complete your profile before adding a cover photo' });
  return row.id;
}

async function assertOwnsBusiness(db: typeof Db, businessId: string, userId: string): Promise<void> {
  const [row] = await db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, businessId)).limit(1);
  if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
  if (row.ownerId !== userId) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your business' });
}

// Profile Enhancement Phase 2.5 task 1's own literal field list.
// `startDate`/`endDate` are plain `YYYY-MM-DD` strings (the `date`
// column's own wire format) — validated by shape here, cross-field
// ("end date required unless current," "end must be >= start") by
// assertValidDateRange below, since zod's own `.refine` can't express
// "differently depending on whether this is a create or a partial
// update" cleanly for updateTimelineEntry's merged-draft check.
const timelineEntryInput = z.object({
  title: z.string().trim().min(1).max(200),
  company: z.string().trim().max(200).optional(),
  location: z.string().trim().max(200).optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid date.'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid date.').optional(),
  isCurrent: z.boolean().optional().default(false),
  description: z.string().trim().max(4000).optional(),
  type: z.enum(TIMELINE_ENTRY_TYPE_VALUES),
});

function assertValidDateRange(isCurrent: boolean, startDate: string, endDate: string | null | undefined): void {
  if (!isCurrent && !endDate) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: 'End date is required unless this is your current role.' });
  }
  if (endDate && endDate < startDate) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: 'End date must be on or after the start date.' });
  }
}

export const profileRouter = createTRPCRouter({
  // Spans both directories (task 3: "/directory/[id] and
  // /business-directory/[id]") — a person's badges are keyed by
  // `userId` (the `user` auth table a member profile links to, via
  // `members.userId`), a business's by `businessId`. Neither directory
  // page ever needs both in one call, hence the union input rather than
  // two separate procedures.
  getVerifications: ownMemberProcedure
    .input(z.union([z.object({ userId: z.string().trim().min(1) }), z.object({ businessId: z.string().uuid() })]))
    .query(async ({ ctx, input }) => {
      if ('userId' in input) {
        await ensureAutoBadges(ctx.db, input.userId);
        return ctx.db
          .select()
          .from(verificationBadges)
          .where(and(eq(verificationBadges.userId, input.userId), notExpired))
          .orderBy(asc(verificationBadges.badgeType));
      }

      return ctx.db
        .select()
        .from(verificationBadges)
        .where(and(eq(verificationBadges.businessId, input.businessId), notExpired))
        .orderBy(asc(verificationBadges.badgeType));
    }),

  // Registration Phase 4.3 — not named in the brief's own task 2 list
  // (which only names `updateComplianceStatus`), but the /profile
  // compliance card and /complete-profile's save gate both need to read
  // current acceptance state before rendering, the same "a query needs
  // to exist alongside the mutation the brief actually asked for"
  // pattern as Phase 2.2's listSkillsCatalog. A user with no row yet
  // (never saved either checkbox) gets all-false/null defaults, not a
  // 404 — same "create on save" shape as every other own-profile query
  // in this codebase.
  getComplianceStatus: protectedProcedure.query(async ({ ctx }) => {
    const [row] = await ctx.db.select().from(userComplianceStatus).where(eq(userComplianceStatus.userId, ctx.userId)).limit(1);
    return row ?? { hasAgreedToPrivacyPolicy: false, hasAgreedToDataProcessing: false, agreedAt: null as Date | null };
  }),

  // Task 2's own field list. `agreedAt` is set the first time both
  // booleans are true together (not on every save, and never cleared
  // once set) — it records the moment of full agreement, not the
  // timestamp of whichever edit happened to touch the row last.
  updateComplianceStatus: protectedProcedure
    .input(
      z.object({
        hasAgreedToPrivacyPolicy: z.boolean(),
        hasAgreedToDataProcessing: z.boolean(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [existing] = await ctx.db
        .select({ agreedAt: userComplianceStatus.agreedAt })
        .from(userComplianceStatus)
        .where(eq(userComplianceStatus.userId, ctx.userId))
        .limit(1);
      const bothAccepted = input.hasAgreedToPrivacyPolicy && input.hasAgreedToDataProcessing;
      const agreedAt = bothAccepted ? (existing?.agreedAt ?? new Date()) : (existing?.agreedAt ?? null);

      const [result] = await ctx.db
        .insert(userComplianceStatus)
        .values({
          userId: ctx.userId,
          hasAgreedToPrivacyPolicy: input.hasAgreedToPrivacyPolicy,
          hasAgreedToDataProcessing: input.hasAgreedToDataProcessing,
          agreedAt,
        })
        .onConflictDoUpdate({
          target: userComplianceStatus.userId,
          set: { hasAgreedToPrivacyPolicy: input.hasAgreedToPrivacyPolicy, hasAgreedToDataProcessing: input.hasAgreedToDataProcessing, agreedAt },
        })
        .returning();
      return result;
    }),

  // Task 2 — JPEG/PNG up to 10MB, resized client-side to 1200x300 by
  // CoverCropModal before it ever reaches here (same "no server-side
  // image library exists in this codebase" limitation as
  // members.updateCompleteProfile's photo field — see BLOCKERS.md).
  // `attribution` is only ever set together with a new upload; there's
  // no separate "edit the credit text alone" endpoint.
  uploadCoverImage: protectedProcedure
    .input(
      z
        .object({
          attribution: z.string().trim().max(200).optional(),
          file: z.object({
            filename: z.string().trim().min(1).max(255),
            contentType: z.enum(['image/jpeg', 'image/png']),
            dataBase64: z.string().min(1),
          }),
        })
        .and(coverTargetInput)
    )
    .mutation(async ({ ctx, input }) => {
      // Resolve/validate the target BEFORE touching storage — uploading
      // first and checking ownership after would write an orphan file
      // to disk (no DB row ever references it) on every rejected
      // request, a real bug caught during this phase's own live
      // verification (see BLOCKERS.md).
      const memberId = input.target === 'member' ? await resolveOwnMemberId(ctx.db, ctx.userId) : null;
      if (input.target === 'business' && ctx.session.user.role !== 'admin') await assertOwnsBusiness(ctx.db, input.businessId, ctx.userId);

      const buffer = Buffer.from(input.file.dataBase64, 'base64');
      if (buffer.length === 0) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Cover photo is empty' });
      if (buffer.length > MAX_COVER_UPLOAD_BYTES) {
        throw new TRPCError({ code: 'PAYLOAD_TOO_LARGE', message: 'Cover photo must be 10MB or smaller' });
      }
      const ext = COVER_MIME_TO_EXT[input.file.contentType];
      const key = `covers/${randomUUID()}.${ext}`;
      const coverImageUrl = await uploadBuffer(buffer, key, input.file.contentType);
      const coverImageAttribution = input.attribution ?? null;

      if (input.target === 'member') {
        const [existing] = await ctx.db.select({ coverImageUrl: members.coverImageUrl }).from(members).where(eq(members.id, memberId!)).limit(1);
        const [result] = await ctx.db
          .update(members)
          .set({ coverImageUrl, coverImageAttribution, updatedAt: new Date() })
          .where(eq(members.id, memberId!))
          .returning();
        if (existing?.coverImageUrl) await deleteStoredFile(existing.coverImageUrl);
        return result;
      }

      const [existing] = await ctx.db.select({ coverImageUrl: businesses.coverImageUrl }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      const [result] = await ctx.db
        .update(businesses)
        .set({ coverImageUrl, coverImageAttribution, updatedAt: new Date() })
        .where(eq(businesses.id, input.businessId))
        .returning();
      if (existing?.coverImageUrl) await deleteStoredFile(existing.coverImageUrl);
      return result;
    }),

  removeCoverImage: protectedProcedure.input(coverTargetInput).mutation(async ({ ctx, input }) => {
    if (input.target === 'member') {
      const memberId = await resolveOwnMemberId(ctx.db, ctx.userId);
      const [existing] = await ctx.db.select({ coverImageUrl: members.coverImageUrl }).from(members).where(eq(members.id, memberId)).limit(1);
      const [result] = await ctx.db
        .update(members)
        .set({ coverImageUrl: null, coverImageAttribution: null, updatedAt: new Date() })
        .where(eq(members.id, memberId))
        .returning();
      if (existing?.coverImageUrl) await deleteStoredFile(existing.coverImageUrl);
      return result;
    }

    if (ctx.session.user.role !== 'admin') await assertOwnsBusiness(ctx.db, input.businessId, ctx.userId);
    const [existing] = await ctx.db.select({ coverImageUrl: businesses.coverImageUrl }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
    const [result] = await ctx.db
      .update(businesses)
      .set({ coverImageUrl: null, coverImageAttribution: null, updatedAt: new Date() })
      .where(eq(businesses.id, input.businessId))
      .returning();
    if (existing?.coverImageUrl) await deleteStoredFile(existing.coverImageUrl);
    return result;
  }),

  // Registration Phase 6.4 task 2 — one link per (target, platform),
  // upserted rather than erroring on a duplicate (re-adding the same
  // platform is how a member/business owner corrects a typo — there's no
  // separate "edit" endpoint in this task's own list). Reuses the same
  // `coverTargetInput`/`resolveOwnMemberId`/`assertOwnsBusiness` as the
  // cover-image mutations above — same member-or-owned-business shape,
  // not a new pattern.
  addSocialLink: protectedProcedure
    .input(
      z
        .object({
          platform: z.enum(SOCIAL_PLATFORM_VALUES),
          profileUrl: z.string().trim().min(1).max(500),
        })
        .and(coverTargetInput)
    )
    .mutation(async ({ ctx, input }) => {
      const validation = validateSocialUrl(input.platform, input.profileUrl);
      if (!validation.valid) throw new TRPCError({ code: 'BAD_REQUEST', message: validation.error });

      const memberId = input.target === 'member' ? await resolveOwnMemberId(ctx.db, ctx.userId) : null;
      if (input.target === 'business') await assertOwnsBusiness(ctx.db, input.businessId, ctx.userId);

      const [result] = await ctx.db
        .insert(socialLinks)
        .values({
          memberId,
          businessId: input.target === 'business' ? input.businessId : null,
          platform: input.platform,
          profileUrl: input.profileUrl,
        })
        .onConflictDoUpdate(
          input.target === 'member'
            ? { target: [socialLinks.memberId, socialLinks.platform], targetWhere: sql`${socialLinks.memberId} IS NOT NULL`, set: { profileUrl: input.profileUrl } }
            : { target: [socialLinks.businessId, socialLinks.platform], targetWhere: sql`${socialLinks.businessId} IS NOT NULL`, set: { profileUrl: input.profileUrl } }
        )
        .returning();
      return result;
    }),

  // Only needs `id` — ownership is resolved from whichever FK the row
  // itself has set, same "resolve by id, check via whichever target is
  // populated" shape as vault.ts's assertOwnsDocument (Phase 4.4), so the
  // caller doesn't need to remember which target type a given link is.
  removeSocialLink: protectedProcedure.input(z.object({ id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    const [row] = await ctx.db.select().from(socialLinks).where(eq(socialLinks.id, input.id)).limit(1);
    if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Social link not found' });

    if (row.memberId) {
      const [member] = await ctx.db.select({ userId: members.userId }).from(members).where(eq(members.id, row.memberId)).limit(1);
      if (!member || member.userId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN' });
    } else if (row.businessId) {
      const [business] = await ctx.db.select({ ownerId: businesses.ownerId }).from(businesses).where(eq(businesses.id, row.businessId)).limit(1);
      if (!business || business.ownerId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN' });
    } else {
      throw new TRPCError({ code: 'FORBIDDEN' });
    }

    await ctx.db.delete(socialLinks).where(eq(socialLinks.id, input.id));
    return { id: input.id };
  }),

  // Public — same visibility tier as the rest of a directory listing's
  // identity fields (photo, cover image); not gated by profile_visibility.
  getSocialLinks: ownMemberProcedure
    .input(z.union([z.object({ memberId: z.string().uuid() }), z.object({ businessId: z.string().uuid() })]))
    .query(async ({ ctx, input }) => {
      if ('memberId' in input) {
        return ctx.db.select().from(socialLinks).where(eq(socialLinks.memberId, input.memberId)).orderBy(asc(socialLinks.platform));
      }
      return ctx.db.select().from(socialLinks).where(eq(socialLinks.businessId, input.businessId)).orderBy(asc(socialLinks.platform));
    }),

  // Registration Phase 6.5 task 2 — "returns encoded QR URL" is read as
  // "the URL a QR code should encode," not a rendered
  // QR image: the actual QR rendering happens client-side via
  // `qrcode.react` (same library/pattern as ListingQrCode and the MFA
  // setup card), which only ever needs a target string, not a
  // pre-rendered image. What this procedure actually does — and what
  // "cache for 24h" actually applies to — is resolving `memberId`/
  // `businessId` into the canonical share URL (handle-or-id, same logic
  // as directory/[id]/page.tsx's own `shareUrl`) and caching *that
  // string* in Redis, since the QR button only calls this lazily on
  // modal open (not on every page load) and repeated opens across many
  // visitors within the cache window skip the DB round-trip entirely.
  // Host comes from `ctx.headers` (real for both server- and
  // client-invoked calls — see the shared /api/trpc route handler),
  // same reasoning as every other host-dependent URL in this app.
  //
  // Task 4 says ".../@handle" — the real route Phase 2.4 built has no
  // "@" prefix (`/[handle]`, confirmed against directory/[id]/page.tsx's
  // own shareUrl construction); an "@"-prefixed URL would just 404, so
  // this follows the real route instead. See BLOCKERS.md.
  generateQR: ownMemberProcedure
    .input(z.union([z.object({ memberId: z.string().uuid() }), z.object({ businessId: z.string().uuid() })]))
    .query(async ({ ctx, input }) => {
      const host = ctx.headers?.get('host') ?? 'abudhabimalayalees.com';
      const cacheKey = 'memberId' in input ? `qr:member:${input.memberId}` : `qr:business:${input.businessId}`;

      const cached = await redis.get(cacheKey);
      if (cached) return { url: cached };

      let url: string;
      if ('memberId' in input) {
        const [row] = await ctx.db.select({ profileHandle: members.profileHandle }).from(members).where(eq(members.id, input.memberId)).limit(1);
        if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Member not found' });
        url = `https://${host}/${row.profileHandle ?? `directory/${input.memberId}`}`;
      } else {
        const [row] = await ctx.db.select({ id: businesses.id }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
        if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
        url = `https://${host}/business-directory/${input.businessId}`;
      }

      await redis.set(cacheKey, url, 'EX', 24 * 60 * 60);
      return { url };
    }),

  // Registration Phase 7.1 task 2 — one call returns the caller's own
  // member progress (if a member row exists) plus every business they
  // own, rather than a target-union input like the cover-image/vault
  // mutations — /dashboard is this procedure's only real caller (see
  // BLOCKERS.md) and needs both at once, not one target per call.
  // `recommendedNextActions` is the incomplete subset of `breakdown` plus
  // `bonusActions`, ordered highest-points-first — bonus items (worth 0
  // score points, e.g. "verify your phone") are still worth recommending
  // even though they don't move the scored percentage.
  getCompletionProgress: protectedProcedure.query(async ({ ctx }) => {
    const [memberRow] = await ctx.db.select().from(members).where(eq(members.userId, ctx.userId)).limit(1);
    const [userRow] = await ctx.db.select({ phoneNumberVerified: user.phoneNumberVerified }).from(user).where(eq(user.id, ctx.userId)).limit(1);

    let memberProgress = null;
    if (memberRow) {
      const [skillsRow] = await ctx.db.select({ total: count() }).from(memberSkills).where(eq(memberSkills.memberId, memberRow.id));
      const skillsCount = skillsRow?.total ?? 0;

      const score = computeCompletenessScore({
        photo: memberRow.photo,
        uaeArea: memberRow.uaeArea,
        careerLevel: memberRow.careerLevel,
        professionalSummary: memberRow.professionalSummary,
        interestsAreas: memberRow.interestsAreas,
        skillsCount,
      });
      const breakdown = buildCompletenessBreakdown({
        photo: memberRow.photo,
        uaeArea: memberRow.uaeArea,
        careerLevel: memberRow.careerLevel,
        professionalSummary: memberRow.professionalSummary,
        interestsAreas: memberRow.interestsAreas,
        skillsCount,
      });
      // Bonus tips — real, useful next steps (task 3's own "Upload cover
      // image"/"Verify phone" examples) that aren't part of the Phase 2.1
      // scoring formula this task says to reuse unchanged; worth 0 points,
      // kept clearly separate from `breakdown` rather than silently folded
      // into the score. See BLOCKERS.md.
      const bonusActions = [
        { key: 'coverImage', label: 'Add a cover photo', complete: !!memberRow.coverImageUrl, points: 0 },
        { key: 'phoneVerified', label: 'Verify your phone number', complete: !!userRow?.phoneNumberVerified, points: 0 },
      ];
      const recommendedNextActions = [...breakdown, ...bonusActions]
        .filter((item) => !item.complete)
        .sort((a, b) => b.points - a.points)
        .map((item) => item.label);

      memberProgress = { score, maxScore: MAX_ACHIEVABLE_COMPLETENESS, breakdown, bonusActions, recommendedNextActions };
    }

    const ownedBusinesses = await ctx.db.select().from(businesses).where(eq(businesses.ownerId, ctx.userId));
    const businessIds = ownedBusinesses.map((b) => b.id);
    const socialLinkRows = businessIds.length
      ? await ctx.db.select({ businessId: socialLinks.businessId }).from(socialLinks).where(inArray(socialLinks.businessId, businessIds))
      : [];
    const businessIdsWithSocialLinks = new Set(socialLinkRows.map((r) => r.businessId));

    const businessProgress = ownedBusinesses.map((b) => {
      const score = computeBusinessCompletenessScore(b);
      const breakdown = buildBusinessCompletenessBreakdown(b);
      const bonusActions = [
        { key: 'video', label: 'Add an intro video', complete: !!b.videoUrl, points: 0 },
        { key: 'socialLinks', label: 'Add your social media links', complete: businessIdsWithSocialLinks.has(b.id), points: 0 },
      ];
      const recommendedNextActions = [...breakdown, ...bonusActions]
        .filter((item) => !item.complete)
        .sort((x, y) => y.points - x.points)
        .map((item) => item.label);

      return { businessId: b.id, name: b.name, score, maxScore: MAX_ACHIEVABLE_BUSINESS_COMPLETENESS, breakdown, bonusActions, recommendedNextActions };
    });

    return { member: memberProgress, businesses: businessProgress };
  }),

  // Registration Phase 8.1 task 3 — "persisted... in user preferences
  // table (for signed-in users)." Anonymous visitors' locale choice
  // lives in a cookie/localStorage only (src/lib/i18n); this is
  // consulted once a session exists, same "create on save, no row means
  // defaults" shape as getComplianceStatus above.
  getLocalePreference: protectedProcedure.query(async ({ ctx }) => {
    const [row] = await ctx.db.select({ locale: userPreferences.locale }).from(userPreferences).where(eq(userPreferences.userId, ctx.userId)).limit(1);
    return { locale: row?.locale ?? null };
  }),

  updateLocalePreference: protectedProcedure
    .input(z.object({ locale: z.enum(LOCALE_VALUES) }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db
        .insert(userPreferences)
        .values({ userId: ctx.userId, locale: input.locale })
        .onConflictDoUpdate({ target: userPreferences.userId, set: { locale: input.locale, updatedAt: new Date() } });
      return { locale: input.locale };
    }),

  // Registration Phase 8.5 — unbriefed but necessary: task 4 only asks
  // for a one-way unsubscribe link (sets `emailNotifications` false), but
  // that leaves no way back in for a signed-in user who changes their
  // mind besides a support request. Small, symmetrical addition — see
  // BLOCKERS.md.
  updateEmailNotifications: protectedProcedure
    .input(z.object({ enabled: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.update(user).set({ emailNotifications: input.enabled, updatedAt: new Date() }).where(eq(user.id, ctx.userId));
      return { enabled: input.enabled };
    }),

  // Profile Enhancement Phase 1.1 task 1 — brief says "takes member_id,"
  // but this is a self-service AI-suggestions feature with a direct
  // Apply-Suggestion write-back into the caller's own profile fields; a
  // caller-supplied member_id would let anyone spend this app's Claude
  // Haiku budget analyzing (and, via applySuggestion below, corrupting)
  // a stranger's profile. Resolved the caller's own member row from
  // ctx.userId instead — same "no input, resolve from session" shape as
  // getCompletionProgress right above. See BLOCKERS.md.
  //
  // Suggestions are cached per-member (profile_ai_suggestions, one row,
  // overwritten) and only regenerated via a real Claude Haiku call once
  // older than SUGGESTIONS_STALE_MS or never computed — the weekly
  // BullMQ job (profile-ai-suggestions-worker.ts) is what keeps that
  // window from mattering for an active member in practice, but this
  // query still has to handle "never run yet" for a brand new profile
  // without waiting on the next cron tick.
  //
  // A member with no `members` row yet returns `hasProfile: false`
  // rather than throwing NOT_FOUND — same "no row means defaults, not an
  // error" contract as getComplianceStatus/getLocalePreference above, so
  // a brand-new signup sees a real empty state instead of a thrown
  // React Query error.
  getProfileOptimizationSuggestions: protectedProcedure.query(async ({ ctx }) => {
    const [memberRow] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
    if (!memberRow) return { hasProfile: false as const, configured: isAiConfigured(), suggestions: [] as ProfileSuggestion[], generatedAt: null };

    const [existing] = await ctx.db.select().from(profileAiSuggestions).where(eq(profileAiSuggestions.memberId, memberRow.id)).limit(1);

    if (!isAiConfigured()) {
      return { hasProfile: true as const, configured: false as const, suggestions: existing?.suggestions ?? [], generatedAt: existing?.generatedAt ?? null };
    }

    const isFresh = existing?.generatedAt && Date.now() - existing.generatedAt.getTime() < SUGGESTIONS_STALE_MS;
    if (isFresh) {
      return { hasProfile: true as const, configured: true as const, suggestions: existing!.suggestions, generatedAt: existing!.generatedAt };
    }

    const snapshot = await buildProfileSnapshot(ctx.db, memberRow.id);
    if (!snapshot) return { hasProfile: false as const, configured: true as const, suggestions: [] as ProfileSuggestion[], generatedAt: null };

    await enforceAiRateLimit('profile-suggestions', ctx.userId);
    const suggestions = await generateProfileSuggestions(snapshot);
    const generatedAt = new Date();
    await ctx.db
      .insert(profileAiSuggestions)
      .values({ memberId: memberRow.id, suggestions, model: 'claude-haiku-4-5-20251001', generatedAt, updatedAt: generatedAt })
      .onConflictDoUpdate({ target: profileAiSuggestions.memberId, set: { suggestions, model: 'claude-haiku-4-5-20251001', generatedAt, updatedAt: generatedAt } });

    return { hasProfile: true as const, configured: true as const, suggestions, generatedAt };
  }),

  // Task 4's "Apply Suggestion button (auto-fills recommended text)" —
  // only wired for `bio`, the one free-text member column /profile (this
  // feature's own page) actually renders an editable input for; see
  // AUTO_FILLABLE_FIELDS in profile-optimizer.ts for why
  // professionalSummary/interestsAreas/skills/photo/socialLinks
  // suggestions carry no suggestedText and the UI links to the relevant
  // section instead, rather than exposing a button that would silently
  // write a value to a field the member has no way to see on this page.
  // Marks the matching suggestion `applied` in the cached row too,
  // purely so the UI can grey it out — it does NOT trigger an early
  // regeneration; that still waits for the normal staleness window or
  // the next weekly job run.
  applySuggestion: protectedProcedure
    .input(
      z.object({
        suggestionId: z.string().uuid(),
        field: z.literal('bio'),
        text: z.string().trim().min(1).max(2000),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [memberRow] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
      if (!memberRow) throw new TRPCError({ code: 'NOT_FOUND', message: 'Complete your profile first.' });

      await ctx.db.update(members).set({ bio: input.text, updatedAt: new Date() }).where(eq(members.id, memberRow.id));

      const [existing] = await ctx.db.select().from(profileAiSuggestions).where(eq(profileAiSuggestions.memberId, memberRow.id)).limit(1);
      if (existing) {
        const updated: ProfileSuggestion[] = existing.suggestions.map((s) => (s.id === input.suggestionId ? { ...s, applied: true } : s));
        await ctx.db.update(profileAiSuggestions).set({ suggestions: updated, updatedAt: new Date() }).where(eq(profileAiSuggestions.memberId, memberRow.id));
      }

      return { field: input.field, text: input.text };
    }),

  // Profile Enhancement Phase 1.2 task 1 — brief says "takes member_id +
  // career_level + skills + experience," but same reasoning as
  // getProfileOptimizationSuggestions above: this is a self-service
  // preview generator the caller applies to their own professional
  // summary, so member_id is dropped and resolved from ctx.userId
  // instead. Skills/occupation/company ("experience") are always read
  // fresh from the DB via buildProfileSnapshot — those fields save
  // immediately elsewhere on this page (skills) or on /profile
  // (occupation/company), so the DB row is never stale mid-form the way
  // careerLevel can be. careerLevel IS accepted as an input because
  // /complete-profile's own career-level Select is local, unsaved form
  // state until "Save & continue" — without this override, generating a
  // summary right after picking a level for the first time would still
  // describe the member's old (or null) saved level. See BLOCKERS.md.
  //
  // Returns a plain preview string — nothing is written to `members`
  // here. The member accepts/edits it client-side and it only persists
  // when they submit the normal updateCompleteProfile save, same
  // "generate, don't auto-apply" contract task 4's UI describes.
  generateProfileSummary: protectedProcedure
    .input(z.object({ careerLevel: z.enum(CAREER_LEVEL_VALUES).optional() }).optional())
    .mutation(async ({ ctx, input }) => {
      const [memberRow] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
      if (!memberRow) throw new TRPCError({ code: 'NOT_FOUND', message: 'Complete your profile first.' });

      if (!isAiConfigured()) {
        throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'AI summary generation is not configured yet.' });
      }

      const snapshot = await buildProfileSnapshot(ctx.db, memberRow.id);
      if (!snapshot) throw new TRPCError({ code: 'NOT_FOUND', message: 'Complete your profile first.' });

      await enforceAiRateLimit('profile-summary', ctx.userId);
      const summary = await generateProfileSummary({
        careerLevel: input?.careerLevel ?? snapshot.careerLevel,
        occupation: snapshot.occupation,
        company: snapshot.company,
        skillNames: snapshot.skillNames,
      });
      if (!summary) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Could not generate a summary right now.' });

      return { summary };
    }),

  // Profile Enhancement Phase 1.3 task 2 — same reconciliation as
  // generateProfileSummary/getProfileOptimizationSuggestions above: the
  // brief's "takes member_id" is dropped in favor of resolving the
  // caller's own member row from ctx.userId, since this is a
  // self-service recommendation list a stranger has no business
  // triggering (or seeing) for someone else's profile. No caching table
  // — unlike Phase 1.1's suggestions (a real per-call Claude Haiku
  // cost), this is a cheap deterministic DB correlation query (see
  // computeSkillRecommendations), so it's safe to recompute on every
  // call and get a live-accurate list — the verification flow's own
  // "adds a skill, recommendation disappears, new ones appear" only
  // works cleanly if this isn't served from a stale cache.
  getSkillRecommendations: protectedProcedure.query(async ({ ctx }) => {
    const [memberRow] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
    if (!memberRow) return { hasProfile: false as const, recommendations: [] };

    const recommendations = await computeSkillRecommendations(ctx.db, memberRow.id);
    return { hasProfile: true as const, recommendations };
  }),

  // Profile Enhancement Phase 1.4 task 3 — same reconciliation as every
  // self-service procedure above: `member_id` dropped, resolved from
  // ctx.userId. This is a query (not a mutation) despite writing a log
  // row and potentially sending an email as side effects — same
  // "side-effecting query" precedent Phase 1.1's own
  // getProfileOptimizationSuggestions already established for this
  // router (compute-and-cache-on-read), not a new pattern.
  calculateStrength: protectedProcedure.query(async ({ ctx }) => {
    const [memberRow] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
    if (!memberRow) return { hasProfile: false as const };

    const result = await calculateAndLogProfileStrength(ctx.db, memberRow.id);
    if (!result) return { hasProfile: false as const };

    // Task 5 — fire inline the moment a crossing is detected, rather
    // than a scheduled sweep (a milestone crossing is a discrete
    // per-member event). sendProfileStrengthMilestoneEmail is itself
    // idempotent (checks emailCampaignLogs before sending), so this is
    // safe to call again on every subsequent crossing detection.
    for (const milestone of result.crossedMilestones) {
      await sendProfileStrengthMilestoneEmail(ctx.userId, milestone, result.score);
    }

    return { hasProfile: true as const, ...result };
  }),

  getNextSteps: protectedProcedure.query(async ({ ctx }) => {
    const [memberRow] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
    if (!memberRow) return { hasProfile: false as const, nextSteps: [] };

    const result = await calculateAndLogProfileStrength(ctx.db, memberRow.id);
    if (!result) return { hasProfile: false as const, nextSteps: [] };

    return { hasProfile: true as const, nextSteps: result.nextSteps };
  }),

  // Profile Enhancement Phase 2.2 task 1 — same `member_id` → `ctx.userId`
  // reconciliation as every self-service procedure in this router: a
  // caller-supplied member_id would let anyone generate a PDF/vCard for
  // a stranger's profile, spending this endpoint's real (if modest)
  // PDF-rendering cost on someone else's data. `ctx.headers` gives the
  // real request host for the QR/profile URL, same source
  // `profile.generateQR` already uses.
  // Phase 2.3 task 7 — "max 10 exports per hour per user," keyed by
  // `ctx.userId` (not IP — this is a `protectedProcedure`, every caller
  // already has a stable user id) via the same fixed-window
  // `checkRateLimit` primitive every other rate-limited procedure in
  // this app uses. Checked AFTER the profile-exists lookup so a user
  // who hasn't completed their profile yet doesn't burn budget on
  // guaranteed-NOT_FOUND calls.
  exportProfile: protectedProcedure
    .input(z.object({ format: z.enum(EXPORT_FORMAT_VALUES) }))
    .query(async ({ ctx, input }) => {
      const [memberRow] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
      if (!memberRow) throw new TRPCError({ code: 'NOT_FOUND', message: 'Complete your profile first.' });

      const rateLimit = await checkRateLimit(`profile-export:user:${ctx.userId}`, 10, 60 * 60);
      if (!rateLimit.allowed) {
        throw new TRPCError({
          code: 'TOO_MANY_REQUESTS',
          message: `You've reached the export limit (10/hour). Try again in ${formatRetryAfter(rateLimit.retryAfterSeconds)}.`,
        });
      }

      const host = ctx.headers?.get('host') ?? 'abudhabimalayalees.com';
      const file = await exportProfile(ctx.db, memberRow.id, input.format, host);
      if (!file) throw new TRPCError({ code: 'NOT_FOUND', message: 'Complete your profile first.' });

      return file;
    }),

  // Profile Enhancement Phase 2.4 task 3 — same `ctx.userId` →
  // `memberRow` reconciliation as exportProfile above: the mutation
  // always targets "my own" member row, no id in the input at all.
  // Scoring is entirely server-side (scoreQuiz), never trusting a
  // client-sent result — the request only ever carries raw answers.
  submitQuiz: protectedProcedure
    .input(
      z.object({
        answers: z.array(z.object({ questionId: z.string(), optionKey: z.enum(['a', 'b', 'c', 'd']) })).length(QUIZ_QUESTIONS.length),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const [memberRow] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
      if (!memberRow) throw new TRPCError({ code: 'NOT_FOUND', message: 'Complete your profile first.' });

      const problems = validateQuizAnswers(input.answers);
      if (problems.length > 0) throw new TRPCError({ code: 'BAD_REQUEST', message: problems[0] });

      const result = scoreQuiz(input.answers);
      const now = new Date();
      const [row] = await ctx.db
        .insert(personalityProfiles)
        .values({
          memberId: memberRow.id,
          workStyle: result.workStyle,
          communicationStyle: result.communicationStyle,
          values: result.values,
          strengths: result.strengths,
          quizAnswers: input.answers,
        })
        .onConflictDoUpdate({
          target: personalityProfiles.memberId,
          set: {
            workStyle: result.workStyle,
            communicationStyle: result.communicationStyle,
            values: result.values,
            strengths: result.strengths,
            quizAnswers: input.answers,
            completedAt: now,
            updatedAt: now,
          },
        })
        .returning();

      // Profile Enhancement Phase 2.7 task 6 — the personality-type
      // title built from workStyle/communicationStyle feeds the
      // similarity text too.
      await recomputeAllProfileEmbeddings(ctx.db);
      return row;
    }),

  // Public — same "gated by the caller, not the procedure" shape as
  // getSocialLinks/getVerifications above: /profile/quiz gates this by
  // it being the signed-in member's own memberId, /directory/[id] gates
  // it behind `member.restricted` at the page level.
  getPersonalityProfile: ownMemberProcedure.input(z.object({ memberId: z.string().uuid() })).query(async ({ ctx, input }) => {
    const [row] = await ctx.db.select().from(personalityProfiles).where(eq(personalityProfiles.memberId, input.memberId)).limit(1);
    return row ?? null;
  }),

  // Profile Enhancement Phase 2.5 task 3 — "end_date required unless
  // is_current=true," enforced here (not just the DB CHECK) so the
  // client gets a real BAD_REQUEST message instead of a raw Postgres
  // constraint error.
  addTimelineEntry: protectedProcedure.input(timelineEntryInput).mutation(async ({ ctx, input }) => {
    const [memberRow] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
    if (!memberRow) throw new TRPCError({ code: 'NOT_FOUND', message: 'Complete your profile first.' });

    assertValidDateRange(input.isCurrent, input.startDate, input.endDate);

    const [{ value: existingCount }] = await ctx.db.select({ value: count() }).from(careerTimeline).where(eq(careerTimeline.memberId, memberRow.id));
    if (existingCount >= 50) throw new TRPCError({ code: 'BAD_REQUEST', message: 'You can add up to 50 timeline entries.' });

    const [row] = await ctx.db
      .insert(careerTimeline)
      .values({
        memberId: memberRow.id,
        title: input.title,
        company: input.company ?? null,
        location: input.location ?? null,
        startDate: input.startDate,
        endDate: input.isCurrent ? null : (input.endDate ?? null),
        isCurrent: input.isCurrent,
        description: input.description ?? null,
        type: input.type,
      })
      .returning();
    return row;
  }),

  // Partial update — only fields present in the input are changed.
  // `startDate`/`isCurrent`/`endDate` are re-validated together as a
  // merged draft (existing values overlaid with whatever the caller
  // sent) since e.g. flipping `isCurrent` to false without also sending
  // a new `endDate` must fall back to checking the entry's *existing*
  // endDate, not silently skip validation.
  updateTimelineEntry: protectedProcedure
    .input(timelineEntryInput.partial().extend({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const { id, ...patch } = input;
      const [existing] = await ctx.db
        .select({ userId: members.userId, startDate: careerTimeline.startDate, endDate: careerTimeline.endDate, isCurrent: careerTimeline.isCurrent })
        .from(careerTimeline)
        .innerJoin(members, eq(members.id, careerTimeline.memberId))
        .where(eq(careerTimeline.id, id))
        .limit(1);
      if (!existing) throw new TRPCError({ code: 'NOT_FOUND', message: 'Timeline entry not found.' });
      if (existing.userId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN' });

      const mergedIsCurrent = patch.isCurrent ?? existing.isCurrent;
      const mergedStartDate = patch.startDate ?? existing.startDate;
      const mergedEndDate = mergedIsCurrent ? null : (patch.endDate !== undefined ? patch.endDate : existing.endDate);
      assertValidDateRange(mergedIsCurrent, mergedStartDate, mergedEndDate ?? undefined);

      const [row] = await ctx.db
        .update(careerTimeline)
        .set({
          ...(patch.title !== undefined ? { title: patch.title } : {}),
          ...(patch.company !== undefined ? { company: patch.company } : {}),
          ...(patch.location !== undefined ? { location: patch.location } : {}),
          ...(patch.description !== undefined ? { description: patch.description } : {}),
          ...(patch.type !== undefined ? { type: patch.type } : {}),
          startDate: mergedStartDate,
          isCurrent: mergedIsCurrent,
          endDate: mergedEndDate,
          updatedAt: new Date(),
        })
        .where(eq(careerTimeline.id, id))
        .returning();
      return row;
    }),

  deleteTimelineEntry: protectedProcedure.input(z.object({ id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    const [existing] = await ctx.db
      .select({ userId: members.userId })
      .from(careerTimeline)
      .innerJoin(members, eq(members.id, careerTimeline.memberId))
      .where(eq(careerTimeline.id, input.id))
      .limit(1);
    if (!existing) throw new TRPCError({ code: 'NOT_FOUND', message: 'Timeline entry not found.' });
    if (existing.userId !== ctx.userId) throw new TRPCError({ code: 'FORBIDDEN' });

    await ctx.db.delete(careerTimeline).where(eq(careerTimeline.id, input.id));
    return { id: input.id };
  }),

  // Public — same "gated by the caller, not the procedure" shape as
  // getPersonalityProfile/getSocialLinks above.
  getTimeline: ownMemberProcedure.input(z.object({ memberId: z.string().uuid() })).query(async ({ ctx, input }) => {
    return ctx.db.select().from(careerTimeline).where(eq(careerTimeline.memberId, input.memberId)).orderBy(desc(careerTimeline.startDate));
  }),

  // Profile Enhancement Phase 2.6 task 3 — public, `memberId`-keyed, same
  // "gated by the caller" shape as getSocialLinks/getPersonalityProfile.
  // Only the badges this member has actually EARNED (joined against the
  // catalog for display fields) — unearned badges + progress is a
  // separate, protected-only procedure below, since "how close am I"
  // is self-only, not public information about another member.
  getBadges: ownMemberProcedure.input(z.object({ memberId: z.string().uuid() })).query(async ({ ctx, input }) => {
    return ctx.db
      .select({ id: badges.id, name: badges.name, description: badges.description, icon: badges.icon, category: badges.category, tier: badges.tier, earnedAt: memberBadges.earnedAt })
      .from(memberBadges)
      .innerJoin(badges, eq(badges.id, memberBadges.badgeId))
      .where(eq(memberBadges.memberId, input.memberId))
      .orderBy(desc(memberBadges.earnedAt));
  }),

  // Profile Enhancement Phase 2.6 task 3 — same `ctx.userId` →
  // `memberRow` ownership pattern as every other self-service mutation
  // in this router. Also called (best-effort, non-blocking) from the
  // handful of key mutations listed in BLOCKERS.md — this is the same
  // engine, just callable directly too, e.g. for a manual "check my
  // badges now" UI action.
  checkAndAwardBadges: protectedProcedure.mutation(async ({ ctx }) => {
    const [memberRow] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
    if (!memberRow) throw new TRPCError({ code: 'NOT_FOUND', message: 'Complete your profile first.' });

    return checkAndAwardBadges(ctx.db, { userId: ctx.userId, memberId: memberRow.id });
  }),

  // Protected, self-only — "/profile/badges shows progress toward
  // unearned ones" (task 5) requires computing every badge's current
  // signal value against this member's own real data, which is more
  // than the public getBadges query above needs to expose for anyone
  // browsing another member's badge shelf.
  getBadgeProgress: protectedProcedure.query(async ({ ctx }) => {
    const [memberRow] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
    if (!memberRow) throw new TRPCError({ code: 'NOT_FOUND', message: 'Complete your profile first.' });

    return getBadgeProgress(ctx.db, { userId: ctx.userId, memberId: memberRow.id });
  }),
});
