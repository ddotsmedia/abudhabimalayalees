import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, count, eq, desc, asc, inArray, isNotNull, isNull, or, sql } from 'drizzle-orm';
import { createTRPCRouter, adminProcedure } from '@/server/trpc/trpc';
import { getCacheStats } from '@/lib/cache';
import {
  members,
  businesses,
  jobs,
  galleryImages,
  events,
  llhRegistrations,
  classifieds,
  posts,
  user,
  verificationBadges,
  licenses,
  complianceAudits,
  documentVault,
  businessReviews,
  caseStudies,
  featuredBusinesses,
  productCategories,
  webVitalsLog,
  services,
  industries,
  businessQa,
  profileEngagementMetrics,
  verificationRequests,
  achievementMilestones,
  professions,
  businessDocuments,
  // SEO Phase 7.5 — the 5 new live-sample checks below (`productCategories`
  // already imported above for the existing featured-businesses code).
  memberSkills,
  skills,
  socialLinks,
  // SEO Phase 7.7 -- the new citation-tracking table, for the admin
  // citation overview widget below.
  businessCitations,
  // Algolia Search Engine (BLOCKERS.md #248) -- the new cross-entity
  // search analytics log, for getSearchAnalyticsSummary below.
  searchAnalyticsLog,
} from '@/server/db/schema';
import { CITATION_STATUS_VALUES } from '@/server/db/schema/business-citations';
import {
  COMPLIANCE_CHECK_TYPE_VALUES,
  CAREER_LEVEL_VALUES,
  UAE_AREA_VALUES,
  BUSINESS_CATEGORY_VALUES,
  REVIEW_FLAGGED_REASON_VALUES,
  FEATURED_TYPE_VALUES,
  IDENTITY_VERIFICATION_TYPE_VALUES,
  IDENTITY_VERIFICATION_STATUS_VALUES,
  PROFESSION_CATEGORY_VALUES,
} from '@/server/db/schema/enums';
import { setBusinessBadge } from '@/lib/badges';
import { recomputeVerificationLevel } from '@/lib/verification-level';
import { recomputeMemberVerificationLevel } from '@/lib/member-verification-level';
import { recomputeTrustScore } from '@/lib/trust-score';
import { sendEmail } from '@/lib/email';
import { normalizeBusinessName, evaluateNap } from '@/lib/nap-validation';
import { computeBusinessCompletenessScore } from '@/lib/business-completeness';
import { CITATION_DIRECTORIES } from '@/lib/citation-tracker';
import { auditAllPages } from '@/lib/heading-audit';
import { auditAllPagesForImageAlt } from '@/lib/image-alt-audit';
import { auditAllPagesForTouchTargets, auditAllPagesForOverflowRisk } from '@/lib/mobile-friendly-audit';
import { auditAllPagesForJsonLd } from '@/lib/json-ld-audit';
import {
  buildLocalBusinessSchema,
  buildProductSchema,
  buildServiceSchema,
  buildFaqSchema,
  buildIndustryCollectionSchema,
  // SEO Phase 7.5 — the 5 new builders' own live-sample checks below.
  buildOrganizationSchema,
  buildJobPostingSchema,
  buildEventSchema,
  buildPersonSchema,
  buildBreadcrumbSchema,
  safeBuildSchema,
  validateJsonLdSchema,
  type BusinessDetail,
  type ClassifiedDetail,
  type JobDetail,
  type EventDetail,
} from '@/lib/schema';
// SEO Phase 7.5 — same real `getSetting`/`resolveContentImage`/
// `getSiteUrl` helpers the homepage/directory pages themselves already
// use for these exact fields, reused here (not re-derived) for the new
// Organization/Person live-sample checks below.
import { getSetting } from '@/lib/settings';
import { resolveContentImage, getSiteUrl } from '@/lib/metadata';

const ADMIN_PAGE_SIZE = 30;
// Registration Phase 4.3 — task 1's own `next_check_at` field implies a
// periodic re-audit cadence; the brief doesn't say how often, so 90 days
// (a quarterly cadence) is a judgment call, not a literal spec value.
const COMPLIANCE_RECHECK_DAYS = 90;

// Registration Phase 7.3 — bulk CSV import. A single request (not
// Classifieds Phase 6's own auto-batched-across-multiple-requests
// pattern) capped at a sane size, since "no partial imports" (task 3)
// means every row has to live inside one DB transaction — batching
// across separate requests would let an earlier batch commit before a
// later one fails, which is exactly the partial-import outcome this
// task rules out.
const MAX_IMPORT_ROWS = 500;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[0-9\s-]{7,20}$/;

// Business Directory Phase 12.1 task 1's own "limit 5-10 featured per
// type" -- picked the generous end of that range (see
// `adminCreateFeaturedBusiness`'s own comment for the per-category vs.
// per-type scoping).
const MAX_FEATURED_PER_TYPE = 10;

type RowOutcome = { row: number; status: 'valid' | 'error' | 'duplicate'; errors: string[] };

function matchEnumValue(raw: string, values: readonly string[]): string | undefined {
  return values.find((v) => v.toLowerCase() === raw.toLowerCase());
}

// Members: name, email, phone, career_level, areas. Task 3's "email
// unique" is the dedup key, so — unlike every optional field below —
// email is treated as required here even though `members.email` itself
// is a nullable column; a bulk-import row with no email has nothing to
// de-duplicate against. Task 1's own literal header is "areas" (plural)
// but `members.uaeArea` is a single enum value, not a list — read as the
// same field, not a new multi-value one; see BLOCKERS.md.
function validateMemberRow(raw: Record<string, string>, row: number) {
  const errors: string[] = [];
  const name = raw.name?.trim();
  const email = raw.email?.trim().toLowerCase();
  const phone = raw.phone?.trim() || undefined;
  const careerLevelRaw = raw.career_level?.trim();
  const areaRaw = raw.areas?.trim();

  if (!name) errors.push('name is required');
  if (!email) errors.push('email is required');
  else if (!EMAIL_REGEX.test(email)) errors.push('invalid email format');
  if (phone && !PHONE_REGEX.test(phone)) errors.push('invalid phone format');

  let careerLevel: string | undefined;
  if (careerLevelRaw) {
    careerLevel = matchEnumValue(careerLevelRaw, CAREER_LEVEL_VALUES);
    if (!careerLevel) errors.push(`invalid career_level "${careerLevelRaw}" (expected one of: ${CAREER_LEVEL_VALUES.join(', ')})`);
  }

  let uaeArea: string | undefined;
  if (areaRaw) {
    uaeArea = matchEnumValue(areaRaw, UAE_AREA_VALUES);
    if (!uaeArea) errors.push(`invalid areas value "${areaRaw}" (expected one of: ${UAE_AREA_VALUES.join(', ')})`);
  }

  if (errors.length > 0) return { outcome: { row, status: 'error', errors } as RowOutcome, data: null };
  return { outcome: null, data: { name: name!, email: email!, phone, careerLevel, uaeArea } };
}

// Businesses: name, category, phone, primary_location, business_hours.
// No natural unique identifier exists for a business the way email does
// for a member — `name` (case-insensitive) is the closest stand-in for
// "duplicate," a judgment call since task 3 doesn't say. `primary_location`
// maps directly onto the existing free-text `businesses.area` column
// (task 1's own name for it, not a second/different field).
function validateBusinessRow(raw: Record<string, string>, row: number) {
  const errors: string[] = [];
  const name = raw.name?.trim();
  const phone = raw.phone?.trim() || undefined;
  const categoryRaw = raw.category?.trim();
  const area = raw.primary_location?.trim() || undefined;
  const businessHours = raw.business_hours?.trim() || undefined;

  if (!name) errors.push('name is required');
  if (phone && !PHONE_REGEX.test(phone)) errors.push('invalid phone format');

  let category: string | undefined;
  if (categoryRaw) {
    category = matchEnumValue(categoryRaw, BUSINESS_CATEGORY_VALUES);
    if (!category) errors.push(`invalid category "${categoryRaw}" (expected one of: ${BUSINESS_CATEGORY_VALUES.join(', ')})`);
  }

  if (errors.length > 0) return { outcome: { row, status: 'error', errors } as RowOutcome, data: null };
  return { outcome: null, data: { name: name!, phone, category, area, businessHours } };
}

// Counts span every domain table, so this lives on its own router rather
// than being bolted onto one of members/businesses/jobs/gallery/events.
export const adminRouter = createTRPCRouter({
  dashboardCounts: adminProcedure.query(async ({ ctx }) => {
    const [
      [membersTotal],
      [businessesTotal],
      [jobsTotal],
      [galleryTotal],
      [eventsTotal],
      [llhTotal],
      [classifiedsTotal],
      [newsTotal],
      [pendingReviewsTotal],
      [pendingCaseStudiesTotal],
      [pendingVerificationsTotal],
    ] = await Promise.all([
      ctx.db.select({ total: count() }).from(members),
      ctx.db.select({ total: count() }).from(businesses),
      ctx.db.select({ total: count() }).from(jobs),
      ctx.db.select({ total: count() }).from(galleryImages),
      ctx.db.select({ total: count() }).from(events),
      ctx.db.select({ total: count() }).from(llhRegistrations),
      ctx.db.select({ total: count() }).from(classifieds),
      ctx.db.select({ total: count() }).from(posts),
      // Business Directory Phase 1.2 — unbriefed but consistent with
      // every other content type already on this dashboard.
      ctx.db.select({ total: count() }).from(businessReviews).where(or(eq(businessReviews.moderationStatus, 'pending'), eq(businessReviews.moderationStatus, 'flagged'))),
      // Business Directory Phase 1.4 — same reasoning, case studies
      // awaiting admin approval.
      ctx.db.select({ total: count() }).from(caseStudies).where(eq(caseStudies.isPublished, false)),
      // Advanced Security Phase 4, re-prompted — task's own literal
      // "Dashboard widget: Pending Verifications: 23 (count)."
      ctx.db.select({ total: count() }).from(verificationRequests).where(eq(verificationRequests.status, 'pending')),
    ]);

    return {
      members: membersTotal?.total ?? 0,
      businesses: businessesTotal?.total ?? 0,
      jobs: jobsTotal?.total ?? 0,
      galleryImages: galleryTotal?.total ?? 0,
      events: eventsTotal?.total ?? 0,
      llhRegistrations: llhTotal?.total ?? 0,
      classifieds: classifiedsTotal?.total ?? 0,
      newsPosts: newsTotal?.total ?? 0,
      pendingReviews: pendingReviewsTotal?.total ?? 0,
      pendingCaseStudies: pendingCaseStudiesTotal?.total ?? 0,
      pendingVerifications: pendingVerificationsTotal?.total ?? 0,
    };
  }),

  // Registration Phase 4.1 task 2 — "manual approval for license/business
  // badges." `license`/`business` are the only two badge types this
  // procedure handles (email/phone/linkedin are auto-granted, see
  // profile.ts's own ensureAutoBadges — an admin has no "approve" action
  // to take for those). `verified: false` deletes the badge row outright
  // rather than leaving a disabled one lying around — there's no
  // "rejected" state in task 1's own schema, just a badge existing or
  // not. Businesses.adminVerifyLicense (Phase 3.1) already has its own
  // approve/reject toggle for a specific `licenses` row; it calls into
  // this same upsert/delete logic for the `license` badge type so
  // approving a license there doesn't leave a second, separate "grant
  // the badge" step for the admin to remember. `business` (task 4's
  // "Phase 3.1 + 4.2") has no other admin surface yet — a real
  // "verified business" program is future work (Phase 4.2) — so this is
  // the only way to grant it for now.
  verifyBadge: adminProcedure
    .input(
      z.object({
        businessId: z.string().uuid(),
        badgeType: z.enum(['license', 'business']),
        verified: z.boolean(),
        expiresAt: z.string().trim().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return setBusinessBadge(ctx.db, input.businessId, input.badgeType, input.verified, input.expiresAt ? new Date(input.expiresAt) : null);
    }),

  // Registration Phase 4.2 — the real business-verification workflow
  // Phase 4.1's own comment above flagged as future work. Paginated,
  // same shape as every other adminList-style query in this codebase.
  getPendingBusinessVerifications: adminProcedure
    .input(z.object({ page: z.number().int().min(1).default(1) }))
    .query(async ({ ctx, input }) => {
      const where = eq(businesses.verificationStatus, 'pending');
      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select()
          .from(businesses)
          .where(where)
          .orderBy(desc(businesses.createdAt))
          .limit(ADMIN_PAGE_SIZE)
          .offset((input.page - 1) * ADMIN_PAGE_SIZE),
        ctx.db.select({ total: count() }).from(businesses).where(where),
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

  // Task 2's "business_id + approval bool + notes." Keeps the Phase 4.1
  // `business` verification badge in sync (setBusinessBadge) so
  // /business-directory/[id]'s existing badge display picks up an
  // approval with no separate step — approving here IS granting the
  // badge, not a parallel action an admin could forget. Notifies the
  // business owner by email (task 4), skipped entirely if there's no
  // linked owner account or no email address on file, and silently
  // logged instead of sent if Resend isn't configured (src/lib/email.ts).
  verifyBusiness: adminProcedure
    .input(
      z.object({
        businessId: z.string().uuid(),
        approved: z.boolean(),
        notes: z.string().trim().max(2000).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [result] = await ctx.db
        .update(businesses)
        .set({
          verificationStatus: input.approved ? 'verified' : 'rejected',
          verificationNotes: input.notes ?? null,
          verifiedAt: new Date(),
          verifiedByAdminId: ctx.userId,
          updatedAt: new Date(),
        })
        .where(eq(businesses.id, input.businessId))
        .returning();

      if (!result) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });

      await setBusinessBadge(ctx.db, input.businessId, 'business', input.approved);

      // Business Directory Phase 8.1 — an approval here can be the
      // moment a business first qualifies for basic/advanced (email,
      // phone, or license badges may already have been in place before
      // this decision), so the tier is recomputed either way, not just
      // on the two dedicated tier-moving actions (adminVerifyLicense,
      // setAddressVerification below). A rejection recomputes too,
      // mostly a no-op, but keeps verificationCheckedAt honest as "the
      // last time this business's standing was actually looked at."
      await recomputeVerificationLevel(ctx.db, input.businessId);

      if (result.ownerId) {
        const [owner] = await ctx.db.select({ email: user.email }).from(user).where(eq(user.id, result.ownerId)).limit(1);
        if (owner?.email) {
          const subject = input.approved ? 'Your business has been verified' : 'Your business verification was not approved';
          const html = input.approved
            ? `<p>Good news — <strong>${result.name}</strong> has been verified on Abu Dhabi Malayalees. The Verified Business badge is now live on your directory listing.</p>`
            : `<p><strong>${result.name}</strong>'s verification was not approved this time.</p>${
                input.notes ? `<p>Reviewer notes: ${input.notes}</p>` : ''
              }<p>You can update your details and re-submit for review.</p>`;
          await sendEmail({ to: owner.email, subject, html });
        }
      }

      return result;
    }),

  // Admin Panel V2 Phase 1A — a distinct action from verifyBusiness's own
  // pending-request approve/reject above: suspending takes an ALREADY
  // verified business down (policy violation, complaint, etc.) without
  // re-running the request-review flow, and reactivating restores it.
  // Mirrors verifyBusiness's own badge-sync + tier-recompute +
  // owner-notify shape. Guarded both directions so this can't be used
  // as a shortcut around the real pending-approval flow (suspend only
  // from 'verified', reactivate only from 'suspended').
  setBusinessSuspension: adminProcedure
    .input(
      z.object({
        businessId: z.string().uuid(),
        suspended: z.boolean(),
        notes: z.string().trim().max(2000).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [current] = await ctx.db.select({ verificationStatus: businesses.verificationStatus }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!current) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
      if (input.suspended && current.verificationStatus !== 'verified') {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Only a verified business can be suspended' });
      }
      if (!input.suspended && current.verificationStatus !== 'suspended') {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Business is not suspended' });
      }

      const [result] = await ctx.db
        .update(businesses)
        .set({
          verificationStatus: input.suspended ? 'suspended' : 'verified',
          verificationNotes: input.notes ?? null,
          verifiedAt: new Date(),
          verifiedByAdminId: ctx.userId,
          updatedAt: new Date(),
        })
        .where(eq(businesses.id, input.businessId))
        .returning();

      if (!result) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });

      // Suspending pulls the public "Verified Business" badge; reactivating restores it.
      await setBusinessBadge(ctx.db, input.businessId, 'business', !input.suspended);
      await recomputeVerificationLevel(ctx.db, input.businessId);

      if (result.ownerId) {
        const [owner] = await ctx.db.select({ email: user.email }).from(user).where(eq(user.id, result.ownerId)).limit(1);
        if (owner?.email) {
          const subject = input.suspended ? 'Your business verification has been suspended' : 'Your business verification has been reinstated';
          const html = input.suspended
            ? `<p><strong>${result.name}</strong>'s verification has been suspended.</p>${
                input.notes ? `<p>Reason: ${input.notes}</p>` : ''
              }<p>Contact us if you believe this is a mistake.</p>`
            : `<p>Good news — <strong>${result.name}</strong>'s verification has been reinstated. The Verified Business badge is live again.</p>`;
          await sendEmail({ to: owner.email, subject, html });
        }
      }

      return result;
    }),

  // Business Directory Phase 8.1 — Premium tier's own distinguishing
  // signal ("business address verified via site visit or ID check," no
  // existing concept anywhere in this codebase covers it). Deliberately
  // a distinct action from verifyBusiness's own pending-request approve/
  // reject flow, mirroring adminVerifyLicense being separate from
  // verifyBusiness too — a business already sitting at Advanced (already
  // 'verified' overall) can be bumped to Premium later, on its own
  // timeline, without re-entering the pending-verification queue.
  // `verified: false` clears the timestamp (an admin correcting a
  // mistaken site-visit confirmation, or downgrading after a lease
  // change) rather than only ever setting it.
  setAddressVerification: adminProcedure
    .input(z.object({ businessId: z.string().uuid(), verified: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const [result] = await ctx.db
        .update(businesses)
        .set({ addressVerifiedAt: input.verified ? new Date() : null, updatedAt: new Date() })
        .where(eq(businesses.id, input.businessId))
        .returning();

      if (!result) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });

      const level = await recomputeVerificationLevel(ctx.db, input.businessId);
      return { ...result, verificationLevel: level };
    }),

  // Business Registration Steps 3-4 — Step 4's "Documents queued for
  // admin review." Same `adminList`-shape as `getPendingBusinessVerifications`
  // right above, but keyed off `business_documents.review_status` (a
  // per-document decision) rather than `businesses.verification_status`
  // (a whole-business decision) — a business can have some documents
  // still queued while others are already approved/rejected.
  getPendingBusinessDocuments: adminProcedure
    .input(z.object({ page: z.number().int().min(1).default(1) }))
    .query(async ({ ctx, input }) => {
      const where = eq(businessDocuments.reviewStatus, 'queued');
      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select({
            id: businessDocuments.id,
            businessId: businessDocuments.businessId,
            businessName: businesses.name,
            documentType: businessDocuments.documentType,
            aiDetectedType: businessDocuments.aiDetectedType,
            aiConfidence: businessDocuments.aiConfidence,
            fileUrl: businessDocuments.fileUrl,
            ocrExtractedData: businessDocuments.ocrExtractedData,
            verificationId: businessDocuments.verificationId,
            ownerConfirmed: businessDocuments.ownerConfirmed,
            uploadDate: businessDocuments.uploadDate,
          })
          .from(businessDocuments)
          .innerJoin(businesses, eq(businesses.id, businessDocuments.businessId))
          .where(where)
          .orderBy(asc(businessDocuments.uploadDate))
          .limit(ADMIN_PAGE_SIZE)
          .offset((input.page - 1) * ADMIN_PAGE_SIZE),
        ctx.db.select({ total: count() }).from(businessDocuments).where(where),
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

  // Approve/reject a single queued document. Re-decidable regardless of
  // current status, same posture as reviewVerification/verifyBusiness
  // above. Deliberately does NOT touch `licenses.isVerified` even for a
  // `documentType: 'license'` row — that's a separate, already-existing
  // admin action (adminVerifyLicense) with its own trigger/email; this
  // procedure only ever moves `business_documents.review_status`.
  reviewBusinessDocument: adminProcedure
    .input(z.object({ documentId: z.string().uuid(), approved: z.boolean(), notes: z.string().trim().max(2000).optional() }))
    .mutation(async ({ ctx, input }) => {
      const [result] = await ctx.db
        .update(businessDocuments)
        .set({
          reviewStatus: input.approved ? 'approved' : 'rejected',
          reviewNotes: input.notes ?? null,
          reviewedByAdminId: ctx.userId,
          reviewedAt: new Date(),
        })
        .where(eq(businessDocuments.id, input.documentId))
        .returning();

      if (!result) throw new TRPCError({ code: 'NOT_FOUND', message: 'Document not found' });
      return result;
    }),

  // Advanced Security Phase 4.1 — the admin queue for member identity
  // verification (Emirates ID/passport, employment). Unbriefed but
  // necessary, same "the brief only names the mutation, a page needs a
  // query to feed it" pattern as getPendingBusinessVerifications above.
  // Joined against `members` for display; a member row can't be missing
  // (verificationRequests.memberId is a NOT NULL FK), so this is a plain
  // inner join, not left-joined defensively.
  // Advanced Security Phase 4, re-prompted — extended with task's own
  // "filter: type, sort (oldest, newest)." Default sort flipped to
  // oldest-first (task's own literal "sort by oldest first" for the
  // queue itself) from this procedure's original newest-first — an
  // admin queue is meant to be worked off the back, not have its newest
  // arrival jump the line. `status` defaults to 'pending' (the queue)
  // but accepts any value so the same procedure serves task 5's
  // "Approved requests move to archive tab" without a second,
  // near-duplicate query.
  getPendingVerifications: adminProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        type: z.enum(IDENTITY_VERIFICATION_TYPE_VALUES).optional(),
        status: z.enum(IDENTITY_VERIFICATION_STATUS_VALUES).default('pending'),
        sort: z.enum(['oldest', 'newest']).default('oldest'),
      })
    )
    .query(async ({ ctx, input }) => {
      const where = input.type ? and(eq(verificationRequests.status, input.status), eq(verificationRequests.verificationType, input.type)) : eq(verificationRequests.status, input.status);
      const orderBy = input.sort === 'oldest' ? asc(verificationRequests.createdAt) : desc(verificationRequests.createdAt);
      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select({
            id: verificationRequests.id,
            memberId: verificationRequests.memberId,
            memberName: members.name,
            memberPhoto: members.photo,
            verificationType: verificationRequests.verificationType,
            status: verificationRequests.status,
            documentUrl: verificationRequests.documentUrl,
            adminNotes: verificationRequests.adminNotes,
            createdAt: verificationRequests.createdAt,
            reviewedAt: verificationRequests.reviewedAt,
            expiresAt: verificationRequests.expiresAt,
          })
          .from(verificationRequests)
          .innerJoin(members, eq(members.id, verificationRequests.memberId))
          .where(where)
          .orderBy(orderBy)
          .limit(ADMIN_PAGE_SIZE)
          .offset((input.page - 1) * ADMIN_PAGE_SIZE),
        ctx.db.select({ total: count() }).from(verificationRequests).where(where),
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

  // Task 3's "approve/reject with notes." Re-decidable regardless of
  // current status (same as verifyBusiness above — an admin correcting a
  // mistaken call doesn't need a separate "undo" action), and always
  // recomputes the member's overall level afterward since an approval can
  // move them up a tier immediately.
  reviewVerification: adminProcedure
    .input(
      z.object({
        requestId: z.string().uuid(),
        approved: z.boolean(),
        notes: z.string().trim().max(2000).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const now = new Date();
      // Task's own "verification expires after 1 year" — set only on
      // approval; a rejected row has nothing to expire.
      const oneYearFromNow = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
      const [result] = await ctx.db
        .update(verificationRequests)
        .set({
          status: input.approved ? 'approved' : 'rejected',
          adminNotes: input.notes ?? null,
          reviewedBy: ctx.userId,
          reviewedAt: now,
          expiresAt: input.approved ? oneYearFromNow : null,
        })
        .where(eq(verificationRequests.id, input.requestId))
        .returning();

      if (!result) throw new TRPCError({ code: 'NOT_FOUND', message: 'Verification request not found' });

      const verificationLevel = await recomputeMemberVerificationLevel(ctx.db, result.memberId);
      await recomputeTrustScore(ctx.db, result.memberId);

      const [member] = await ctx.db.select({ userId: members.userId }).from(members).where(eq(members.id, result.memberId)).limit(1);
      if (member?.userId) {
        const [owner] = await ctx.db.select({ email: user.email }).from(user).where(eq(user.id, member.userId)).limit(1);
        if (owner?.email) {
          const subject = input.approved ? 'Your verification request was approved' : 'Your verification request was not approved';
          const html = input.approved
            ? `<p>Good news — your ${result.verificationType} verification has been approved. Your profile's verification level is now ${verificationLevel}.</p>`
            : `<p>Your ${result.verificationType} verification was not approved this time.</p>${
                input.notes ? `<p>Reviewer notes: ${input.notes}</p>` : ''
              }<p>You can re-submit with updated documentation.</p>`;
          await sendEmail({ to: owner.email, subject, html });
        }
      }

      return { ...result, verificationLevel };
    }),

  // Registration Phase 4.3 task 2 — "marks checks as pass/fail based on"
  // the brief's own 4 rules. A bulk sweep over every member and every
  // business (not a single-target audit) — the brief's own verify
  // checklist says "admin audit runs on users/businesses" (plural), and
  // task 3's dashboard needs status "per user/business" across the
  // whole community, which only a full sweep can populate. Upserts each
  // (target, check_type) row rather than inserting a growing history —
  // see compliance.ts's own comment on why. Batches badge/license
  // lookups into 2 queries total (not one query per member/business) to
  // keep this reasonable at real scale.
  runComplianceAudit: adminProcedure.mutation(async ({ ctx }) => {
    const now = new Date();
    const nextCheckAt = new Date(now.getTime() + COMPLIANCE_RECHECK_DAYS * 24 * 60 * 60 * 1000);

    const allMembers = await ctx.db.select({ id: members.id, userId: members.userId, uaeArea: members.uaeArea }).from(members);
    const allBusinesses = await ctx.db.select({ id: businesses.id, businessHours: businesses.businessHours }).from(businesses);

    const memberUserIds = allMembers.map((m) => m.userId).filter((id): id is string => !!id);
    const badgeRows = memberUserIds.length
      ? await ctx.db
          .select({ userId: verificationBadges.userId, badgeType: verificationBadges.badgeType })
          .from(verificationBadges)
          .where(inArray(verificationBadges.userId, memberUserIds))
      : [];
    const verifiedTypesByUser = new Map<string, Set<string>>();
    for (const row of badgeRows) {
      if (!row.userId) continue;
      if (!verifiedTypesByUser.has(row.userId)) verifiedTypesByUser.set(row.userId, new Set());
      verifiedTypesByUser.get(row.userId)!.add(row.badgeType);
    }

    const businessIds = allBusinesses.map((b) => b.id);
    const licenseRows = businessIds.length
      ? await ctx.db.select({ businessId: licenses.businessId, expiryDate: licenses.expiryDate }).from(licenses).where(inArray(licenses.businessId, businessIds))
      : [];
    const currentLicenseBusinessIds = new Set(licenseRows.filter((l) => l.expiryDate && l.expiryDate > now).map((l) => l.businessId));

    // "PII protection = phone/email verified" read as *both*, not
    // either — a compliance "protection" check passing on partial
    // verification would be a weaker guarantee than the name implies.
    // "Contact accuracy = name + location filled" — `members.name` is
    // a NOT NULL column already, so this reduces to "is uaeArea set";
    // implemented literally rather than inventing a stricter name check
    // the brief didn't ask for. See BLOCKERS.md.
    const memberChecks = allMembers.flatMap((m) => {
      const verifiedTypes = m.userId ? verifiedTypesByUser.get(m.userId) : undefined;
      const piiPass = !!verifiedTypes?.has('email') && !!verifiedTypes?.has('phone');
      const contactPass = !!m.uaeArea;
      return [
        { memberId: m.id, complianceCheckType: 'pii_protection' as const, status: (piiPass ? 'pass' : 'fail') as 'pass' | 'fail' },
        { memberId: m.id, complianceCheckType: 'contact_accuracy' as const, status: (contactPass ? 'pass' : 'fail') as 'pass' | 'fail' },
      ];
    });

    const businessChecks = allBusinesses.flatMap((b) => {
      const licensePass = currentLicenseBusinessIds.has(b.id);
      const hoursPass = !!b.businessHours?.trim();
      return [
        { businessId: b.id, complianceCheckType: 'license_current' as const, status: (licensePass ? 'pass' : 'fail') as 'pass' | 'fail' },
        { businessId: b.id, complianceCheckType: 'business_hours' as const, status: (hoursPass ? 'pass' : 'fail') as 'pass' | 'fail' },
      ];
    });

    for (const check of memberChecks) {
      await ctx.db
        .insert(complianceAudits)
        .values({ ...check, lastCheckedAt: now, nextCheckAt })
        .onConflictDoUpdate({
          target: [complianceAudits.memberId, complianceAudits.complianceCheckType],
          targetWhere: sql`${complianceAudits.memberId} IS NOT NULL`,
          set: { status: check.status, lastCheckedAt: now, nextCheckAt },
        });
    }
    for (const check of businessChecks) {
      await ctx.db
        .insert(complianceAudits)
        .values({ ...check, lastCheckedAt: now, nextCheckAt })
        .onConflictDoUpdate({
          target: [complianceAudits.businessId, complianceAudits.complianceCheckType],
          targetWhere: sql`${complianceAudits.businessId} IS NOT NULL`,
          set: { status: check.status, lastCheckedAt: now, nextCheckAt },
        });
    }

    const allChecks = [...memberChecks, ...businessChecks];
    return {
      membersAudited: allMembers.length,
      businessesAudited: allBusinesses.length,
      passCount: allChecks.filter((c) => c.status === 'pass').length,
      failCount: allChecks.filter((c) => c.status === 'fail').length,
    };
  }),

  // Aggregate pass/fail counts per check type, for the admin dashboard
  // widget (task 3). Reflects whatever the most recent
  // runComplianceAudit call last wrote — empty/zero until an admin runs
  // it at least once.
  getComplianceSummary: adminProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db.select({ complianceCheckType: complianceAudits.complianceCheckType, status: complianceAudits.status }).from(complianceAudits);
    const summary = Object.fromEntries(COMPLIANCE_CHECK_TYPE_VALUES.map((type) => [type, { pass: 0, fail: 0 }])) as Record<
      (typeof COMPLIANCE_CHECK_TYPE_VALUES)[number],
      { pass: number; fail: number }
    >;
    for (const row of rows) summary[row.complianceCheckType][row.status]++;
    return summary;
  }),

  // Per-target detail for task 3's "per user/business" granularity —
  // used by a small expandable section in /admin/members and
  // /admin/businesses rather than batching compliance into those
  // routers' own adminList queries (kept this phase's changes contained
  // to admin.ts rather than touching members.ts/businesses.ts).
  getMemberCompliance: adminProcedure.input(z.object({ memberId: z.string().uuid() })).query(async ({ ctx, input }) => {
    return ctx.db.select().from(complianceAudits).where(eq(complianceAudits.memberId, input.memberId));
  }),
  getBusinessCompliance: adminProcedure.input(z.object({ businessId: z.string().uuid() })).query(async ({ ctx, input }) => {
    return ctx.db.select().from(complianceAudits).where(eq(complianceAudits.businessId, input.businessId));
  }),

  // SEO Phase 4.1 tasks 1/2 — local business listings NAP (Name/Address/
  // Phone) consistency audit for /admin/seo-audit.
  //
  // Deliberately a live, stateless `adminProcedure.query()` — NOT a
  // persisted table + upsert like Registration Phase 4.3's
  // `runComplianceAudit`/`complianceAudits` above. That precedent needed
  // persistence for reasons genuinely absent here: a scheduled
  // re-check cadence (`nextCheckAt`) and a growing per-target history an
  // admin could review across time. This task's own brief just asks for
  // "an admin page shows a list of businesses with NAP inconsistencies"
  // — recomputed fresh on every page load is both correct (never
  // stale) and trivially cheap at this app's real business count
  // (single digits as of this phase — confirmed in recent SEO phases'
  // own verification runs). Would reconsider only if this app's real
  // business count grew to a scale where a full-table scan on every
  // admin page load stopped being cheap — no migration/new table added
  // for this task. See BLOCKERS.md.
  //
  // Three independent flags per business:
  // - `phoneFormatInvalid`: `phone` is set but doesn't match the new
  //   `NAP_PHONE_REGEX` (`+971XXXXXXXXX`-style) enforced going forward
  //   on new writes (see businesses.ts's registerBusiness/
  //   updateMyBusiness/adminUpdate). Flags PRE-EXISTING non-conforming
  //   data for a human to review — read-only, never rewrites the value.
  // - `addressIncomplete`: `address` or `area` is missing/empty. Both
  //   feed `buildLocalBusinessSchema`'s `PostalAddress` (streetAddress/
  //   addressLocality) — a business missing either has an incomplete
  //   NAP address for local-SEO purposes even though neither column is
  //   DB-required for a pre-existing row.
  // - `possibleDuplicateName`: deliberately the SIMPLEST real,
  //   checkable heuristic — an exact match after
  //   trim + collapse-internal-whitespace + lowercase against another
  //   real business's name. NOT a fuzzy/Levenshtein similarity engine —
  //   that would be real scope creep for a "flag obvious duplicates"
  //   ask. Catches the same class of pre-existing near-duplicate this
  //   project's own SEO Phase 2.1 session found in production
  //   ("...Test..."-named rows), i.e. the same real business registered
  //   twice with only cosmetic (whitespace/case) differences.
  getNapAudit: adminProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select({
        id: businesses.id,
        name: businesses.name,
        phone: businesses.phone,
        address: businesses.address,
        area: businesses.area,
        emirate: businesses.emirate,
        status: businesses.status,
        // SEO Phase 7.7 -- threaded through so the admin table can show
        // (and offer a "Mark verified" action for) the new manual
        // confirmation timestamp, without a second per-row query.
        napVerifiedAt: businesses.napVerifiedAt,
      })
      .from(businesses);

    // SEO Phase 7.7 -- `normalizeBusinessName`/`evaluateNap`
    // (src/lib/nap-validation.ts) factored out of this procedure's own
    // former inline logic, so `businesses.checkNAPConsistency` (the new
    // single-business owner-facing variant) can reuse the exact same
    // rules instead of a second, hand-copied implementation. Output
    // shape and behavior here are unchanged.
    const idsByNormalizedName = new Map<string, string[]>();
    for (const row of rows) {
      const key = normalizeBusinessName(row.name);
      const existing = idsByNormalizedName.get(key);
      if (existing) existing.push(row.id);
      else idsByNormalizedName.set(key, [row.id]);
    }

    const items = rows.map((row) => {
      const duplicateIds = idsByNormalizedName.get(normalizeBusinessName(row.name)) ?? [];
      const ownDuplicates = duplicateIds.filter((id) => id !== row.id);
      const result = evaluateNap(row, ownDuplicates);

      return {
        id: row.id,
        name: row.name,
        phone: row.phone,
        address: row.address,
        area: row.area,
        emirate: row.emirate,
        status: row.status,
        napVerifiedAt: row.napVerifiedAt,
        ...result,
      };
    });

    // Flagged rows first, so an admin scanning the page sees what needs
    // action before scrolling past every already-consistent row.
    items.sort((a, b) => Number(b.hasAnyIssue) - Number(a.hasAnyIssue));

    return {
      items,
      total: items.length,
      flaggedCount: items.filter((i) => i.hasAnyIssue).length,
    };
  }),

  // SEO Phase 7.7 -- "nap_verified_at" (businesses.ts's own column
  // comment). A plain, explicit, admin-only "I looked at this
  // business's NAP data and confirmed it's accurate" action -- never
  // set automatically, and never implicitly cleared by a later data
  // change (see that column's own comment for why).
  markNapVerified: adminProcedure.input(z.object({ businessId: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    const [updated] = await ctx.db
      .update(businesses)
      .set({ napVerifiedAt: new Date() })
      .where(eq(businesses.id, input.businessId))
      .returning({ id: businesses.id, napVerifiedAt: businesses.napVerifiedAt });
    if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
    return updated;
  }),

  // SEO Phase 7.7 task 4 -- Local SEO Dashboard widgets for
  // /admin/seo-audit: real businesses-by-emirate counts (reusing the
  // existing `businesses.emirate` column, Business Directory Phase
  // 10.1), a real completeness-score distribution (reusing
  // `computeBusinessCompletenessScore`, Registration Phase 7.1 -- not a
  // second, competing scoring function), and a citation-coverage
  // summary (see `admin.getCitationOverview` below, kept as a separate
  // procedure since it queries a different table with its own real
  // cost, but its headline numbers are folded into this dashboard's own
  // return shape for one page-load). `postalCode` is deliberately NOT
  // included as an "action item" metric -- no such column exists
  // anywhere on `businesses` (checked; the real column is
  // `postalAddress`, a PO-Box-style mailing address, a different real
  // concept -- see BLOCKERS.md) -- fabricating a metric for a field
  // this app never collects would violate this project's own standing
  // "don't fabricate" rule, so this dashboard says so explicitly rather
  // than inventing a number.
  getLocalSeoDashboard: adminProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select({
        id: businesses.id,
        emirate: businesses.emirate,
        logoUrl: businesses.logoUrl,
        description: businesses.description,
        category: businesses.category,
        area: businesses.area,
        businessHours: businesses.businessHours,
        status: businesses.status,
      })
      .from(businesses)
      .where(eq(businesses.status, 'published'));

    const byEmirate = new Map<string, number>();
    for (const r of rows) byEmirate.set(r.emirate, (byEmirate.get(r.emirate) ?? 0) + 1);

    // Registration Phase 7.1's own real weighted score, bucketed into 4
    // real, human-readable bands for a distribution chart -- not a
    // fabricated 5th "perfect" band, since 100 already IS the top of
    // the 76-100 band.
    const buckets = { '0-25': 0, '26-50': 0, '51-75': 0, '76-100': 0 };
    let missingLogoCount = 0;
    let missingDescriptionCount = 0;
    let missingHoursCount = 0;
    for (const r of rows) {
      const score = computeBusinessCompletenessScore({
        logoUrl: r.logoUrl,
        description: r.description,
        category: r.category,
        area: r.area,
        businessHours: r.businessHours,
      });
      if (score <= 25) buckets['0-25']++;
      else if (score <= 50) buckets['26-50']++;
      else if (score <= 75) buckets['51-75']++;
      else buckets['76-100']++;
      if (!r.logoUrl) missingLogoCount++;
      if (!r.description?.trim()) missingDescriptionCount++;
      if (!r.businessHours?.trim()) missingHoursCount++;
    }

    return {
      totalPublished: rows.length,
      byEmirate: Array.from(byEmirate.entries())
        .map(([emirate, total]) => ({ emirate, total }))
        .sort((a, b) => b.total - a.total),
      completenessDistribution: buckets,
      actionItems: {
        missingLogoCount,
        missingDescriptionCount,
        missingHoursCount,
      },
      // Disclosed explicitly (see this procedure's own header comment)
      // rather than silently omitted, so the dashboard can render an
      // honest "not collected" note instead of a metric appearing to be
      // simply zero.
      postalCodeFieldExists: false,
    };
  }),

  // SEO Phase 7.7 -- admin-wide citation coverage summary, reusing the
  // same static directory catalog + real `business_citations` rows the
  // owner-facing `seo.getCitationStatus` uses (src/lib/citation-
  // tracker.ts), aggregated across every published business rather than
  // one at a time. Real counts only -- no scraping/verification happens
  // anywhere in this app (see business-citations.ts's own header
  // comment), so "verified" here always means "an admin/owner marked
  // this verified," never "this app confirmed it against the real
  // third-party site."
  getCitationOverview: adminProcedure.query(async ({ ctx }) => {
    const totalDirectories = CITATION_DIRECTORIES.length;
    const [publishedCountRows, statusRows] = await Promise.all([
      ctx.db.select({ total: count() }).from(businesses).where(eq(businesses.status, 'published')),
      ctx.db
        .select({ status: businessCitations.status, total: count() })
        .from(businessCitations)
        .groupBy(businessCitations.status),
    ]);
    const publishedCount = publishedCountRows[0]?.total ?? 0;
    const statusCounts: Record<string, number> = Object.fromEntries(CITATION_STATUS_VALUES.map((s) => [s, 0]));
    for (const r of statusRows) statusCounts[r.status] = Number(r.total);
    const maxPossibleRows = publishedCount * totalDirectories;
    const touchedRows = statusRows.reduce((sum, r) => sum + Number(r.total), 0);

    return {
      totalDirectories,
      publishedBusinessCount: publishedCount,
      statusCounts,
      // How many (business, directory) combinations have ANY status row
      // at all vs. the theoretical max (every published business x
      // every directory) -- an honest "how much of the surface has been
      // touched at all" number, distinct from `statusCounts.verified`
      // (how many are actually confirmed live).
      touchedRows,
      maxPossibleRows,
    };
  }),

  // SEO Phase 7.7 — "/admin/citations showing current data... tracking"
  // per-business drill-down list. One grouped query against
  // `business_citations` (not one query per business — real N+1
  // avoidance) merged in memory with the published-business list, so
  // the admin page can show each business's own real completed-vs-total
  // count without a per-row round trip. The page itself then reuses
  // `seo.getCitationStatus`/`updateCitationStatus` (already
  // admin-authorized, see seo.ts's own `assertOwnerOrAdmin`) to drill
  // into one business's full checklist on demand.
  getCitationsByBusiness: adminProcedure.query(async ({ ctx }) => {
    const [bizRows, citationRows] = await Promise.all([
      ctx.db
        .select({ id: businesses.id, name: businesses.name, emirate: businesses.emirate })
        .from(businesses)
        .where(eq(businesses.status, 'published'))
        .orderBy(asc(businesses.name)),
      ctx.db
        .select({ businessId: businessCitations.businessId, status: businessCitations.status, total: count() })
        .from(businessCitations)
        .groupBy(businessCitations.businessId, businessCitations.status),
    ]);

    const summary = new Map<string, { completed: number; touched: number }>();
    for (const r of citationRows) {
      const cur = summary.get(r.businessId) ?? { completed: 0, touched: 0 };
      cur.touched += Number(r.total);
      if (r.status === 'listed' || r.status === 'verified') cur.completed += Number(r.total);
      summary.set(r.businessId, cur);
    }

    return {
      totalDirectories: CITATION_DIRECTORIES.length,
      businesses: bizRows.map((b) => ({
        id: b.id,
        name: b.name,
        emirate: b.emirate,
        completedCount: summary.get(b.id)?.completed ?? 0,
        touchedCount: summary.get(b.id)?.touched ?? 0,
      })),
    };
  }),

  // SEO Phase 5.1 task 4 — "flag pages with missing H1, multiple H1s,
  // improper nesting." Same live/stateless posture as `getNapAudit` above
  // (recomputed fresh on every load, nothing persisted), but the "data"
  // being audited is page/component *source*, not a DB table — see
  // `src/lib/heading-audit.ts`'s own header comment for why a static
  // source scan is the right fit here (this app's real deployment keeps
  // `src/` on disk, unlike a stripped container image) and for the two
  // disclosed gaps vs. a true rendered-DOM audit (heading order is
  // import-order, not JSX-render-order; "improper nesting" is checked as
  // "orphan levels" — a level used with zero instances of the level
  // directly above it anywhere on the page — not full order validation).
  getHeadingAudit: adminProcedure.query(() => {
    const pages = auditAllPages();
    return {
      pages,
      total: pages.length,
      flaggedCount: pages.filter((p) => p.hasAnyIssue).length,
    };
  }),

  // SEO Phase 5.2 task 4 — "/admin/seo-audit scans for missing/empty alt
  // attributes, flags images without alt." Same static source-scan
  // posture and shared import-graph walk as `getHeadingAudit` right above
  // (see `src/lib/image-alt-audit.ts`'s own header comment for the exact
  // "missing" vs. "empty" distinction and its one disclosed limitation —
  // it can't statically evaluate what a JSX expression alt actually
  // renders to, only whether one is present).
  getImageAltAudit: adminProcedure.query(() => {
    const pages = auditAllPagesForImageAlt();
    return {
      pages,
      total: pages.length,
      flaggedCount: pages.filter((p) => p.hasAnyIssue).length,
    };
  }),

  // SEO Phase 6.1 task 5 — "/admin/seo-audit shows Core Web Vitals."
  // Real, stateless aggregation over `web_vitals_log` (see that table's
  // own schema comment) — same "recomputed fresh, nothing pre-rolled-up"
  // posture as `getNapAudit`. `p75` (the 75th percentile, computed with
  // Postgres's own `percentile_cont` rather than approximated in JS) is
  // Google's own real Core Web Vitals methodology, not an average — a
  // metric "passes" at the 75th percentile, not on its mean. Scoped to
  // the last 7 days so a stale metric from months ago doesn't drag down
  // a page that's since been fixed. Grouped by metric `name` only (not
  // also by `path`) — this app's real traffic volume (confirmed low in
  // every prior phase's own verification) is too sparse to support a
  // meaningful per-path breakdown without every bucket reading "1
  // sample," which would be false precision, not real signal.
  getWebVitalsSummary: adminProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select({
        name: webVitalsLog.name,
        count: sql<number>`count(*)`,
        p75: sql<number>`percentile_cont(0.75) within group (order by ${webVitalsLog.value})`,
        avg: sql<number>`avg(${webVitalsLog.value})`,
        goodCount: sql<number>`count(*) filter (where ${webVitalsLog.rating} = 'good')`,
        poorCount: sql<number>`count(*) filter (where ${webVitalsLog.rating} = 'poor')`,
      })
      .from(webVitalsLog)
      .where(sql`${webVitalsLog.createdAt} >= now() - interval '7 days'`)
      .groupBy(webVitalsLog.name);

    return {
      metrics: rows.map((r) => ({
        name: r.name,
        count: Number(r.count),
        p75: Number(r.p75),
        avg: Number(r.avg),
        goodCount: Number(r.goodCount),
        poorCount: Number(r.poorCount),
      })),
      windowDays: 7,
    };
  }),

  // Algolia Search Engine (BLOCKERS.md #248) -- real search-analytics
  // reporting over the new `search_analytics_log` table (see that
  // table's own schema comment for the full "why a genuinely separate
  // table from search_query_log" reasoning). Same "recomputed fresh,
  // nothing pre-rolled-up," 7-day-window posture as
  // `getWebVitalsSummary` right above. Feeds a new section on
  // /admin/seo-audit rather than a whole new admin page, per this
  // app's own established "add a section to the existing admin tooling
  // page" pattern (see e.g. that same page's Core Web Vitals/Local SEO
  // Dashboard sections). "No-results searches" is deliberately shown
  // separately from "popular searches" -- it's a real, actionable
  // content/inventory gap signal (a real query real visitors typed
  // that this app currently can't answer), and a query can be both
  // frequent AND zero-result at once, which is the strongest version
  // of that signal. This works entirely off this app's own real,
  // already-shipped native search (search.advancedSearch/jobs.list/
  // members.list) -- zero Algolia dependency, populated regardless of
  // whether Algolia is ever configured.
  getSearchAnalyticsSummary: adminProcedure.query(async ({ ctx }) => {
    const windowCondition = sql`${searchAnalyticsLog.createdAt} >= now() - interval '7 days'`;

    const [popularRows, noResultsRows, trendRows, totalRow] = await Promise.all([
      ctx.db
        .select({
          entityType: searchAnalyticsLog.entityType,
          searchQuery: searchAnalyticsLog.searchQuery,
          searchCount: count(),
          avgResultCount: sql<number>`avg(${searchAnalyticsLog.resultCount})`,
        })
        .from(searchAnalyticsLog)
        .where(and(windowCondition, isNotNull(searchAnalyticsLog.searchQuery)))
        .groupBy(searchAnalyticsLog.entityType, searchAnalyticsLog.searchQuery)
        .orderBy(desc(count()))
        .limit(15),
      ctx.db
        .select({
          entityType: searchAnalyticsLog.entityType,
          searchQuery: searchAnalyticsLog.searchQuery,
          searchCount: count(),
        })
        .from(searchAnalyticsLog)
        .where(and(windowCondition, isNotNull(searchAnalyticsLog.searchQuery), eq(searchAnalyticsLog.resultCount, 0)))
        .groupBy(searchAnalyticsLog.entityType, searchAnalyticsLog.searchQuery)
        .orderBy(desc(count()))
        .limit(15),
      ctx.db
        .select({
          day: sql<string>`to_char(${searchAnalyticsLog.createdAt}, 'YYYY-MM-DD')`,
          searchCount: count(),
        })
        .from(searchAnalyticsLog)
        .where(windowCondition)
        .groupBy(sql`to_char(${searchAnalyticsLog.createdAt}, 'YYYY-MM-DD')`)
        .orderBy(sql`to_char(${searchAnalyticsLog.createdAt}, 'YYYY-MM-DD')`),
      ctx.db.select({ total: count() }).from(searchAnalyticsLog).where(windowCondition),
    ]);

    return {
      windowDays: 7,
      totalSearches: totalRow[0]?.total ?? 0,
      popular: popularRows.map((r) => ({
        entityType: r.entityType,
        query: r.searchQuery ?? '',
        searchCount: Number(r.searchCount),
        avgResultCount: Math.round(Number(r.avgResultCount) * 10) / 10,
      })),
      noResults: noResultsRows.map((r) => ({
        entityType: r.entityType,
        query: r.searchQuery ?? '',
        searchCount: Number(r.searchCount),
      })),
      trend: trendRows.map((r) => ({ day: r.day, searchCount: Number(r.searchCount) })),
    };
  }),

  // SEO Phase 6.2 task 4/3/5 — "buttons/links min 48x48px... confirm
  // pages work on 320px without horizontal scroll... admin: add
  // mobile-friendly checker (flag issues)." Same static source-scan
  // posture as `getHeadingAudit`/`getImageAltAudit` — see `src/lib/
  // mobile-friendly-audit.ts`'s own header comments for the exact
  // touch-target heuristic (small `size-N` class + `aria-label`, since
  // every icon-only button in this codebase sets one) and the overflow-
  // risk heuristic (a fixed `w-[Npx]` wider than a 320px viewport,
  // cross-referenced against whether the same file has its own
  // `overflow-x-auto` container), plus each one's disclosed false-
  // positive class (a `hidden md:flex`-wrapped desktop-only button gets
  // flagged even though it's never mobile-visible — this static scan
  // can't see ancestor responsive-visibility classes).
  getMobileFriendlyAudit: adminProcedure.query(() => {
    const touchTargetPages = auditAllPagesForTouchTargets();
    const overflowPages = auditAllPagesForOverflowRisk();
    return {
      touchTargetPages,
      touchTargetTotal: touchTargetPages.length,
      touchTargetFlaggedCount: touchTargetPages.filter((p) => p.hasAnyIssue).length,
      overflowPages: overflowPages.filter((p) => p.issues.length > 0),
      overflowFlaggedCount: overflowPages.filter((p) => p.hasAnyIssue).length,
    };
  }),

  // SEO Phase 7.3 task 1/3 — "audit and consolidate all JSON-LD... admin
  // tool... parse blocks, validate against schema.org." Two halves: the
  // static per-page source scan (`auditAllPagesForJsonLd`, same posture
  // as `getHeadingAudit`) plus this live half — one REAL sample row per
  // schema-emitting type (deliberately minimal, directly-selected
  // fields, not each page's full multi-query hydration; see this
  // procedure's own comments below), run through the actual `build*
  // Schema` functions and `validateJsonLdSchema`. When no real sample
  // row exists yet for a type (e.g. this environment currently has zero
  // published businesses — a standing fact disclosed since SEO Phase
  // 6.2/7.2), that type is honestly reported as `sampleAvailable: false`
  // rather than silently skipped or faked.
  getJsonLdAudit: adminProcedure.query(async ({ ctx }) => {
    const sourceAudit = auditAllPagesForJsonLd();

    type LiveCheck = { type: string; page: string; sampleAvailable: boolean; valid: boolean; errors: string[] };
    const liveChecks: LiveCheck[] = [];

    // LocalBusiness — minimal real fields this builder actually reads
    // (see buildLocalBusinessSchema's own destructuring in schema.ts),
    // not the full `businesses.getById` join/aggregate hydration the
    // real page performs — proportionate for a structural smoke test,
    // not a re-implementation of that whole procedure.
    const [sampleBusiness] = await ctx.db
      .select({
        id: businesses.id,
        name: businesses.name,
        companyDescription: businesses.companyDescription,
        description: businesses.description,
        address: businesses.address,
        area: businesses.area,
        emirate: businesses.emirate,
        postalAddress: businesses.postalAddress,
        phone: businesses.phone,
        email: businesses.email,
        website: businesses.website,
        latitude: businesses.latitude,
        longitude: businesses.longitude,
      })
      .from(businesses)
      .limit(1);
    if (sampleBusiness) {
      const result = safeBuildSchema(() =>
        buildLocalBusinessSchema(sampleBusiness as unknown as BusinessDetail, { avgRating: null, reviewCount: 0 } as never, null)
      );
      const validation = result ? validateJsonLdSchema(result) : { valid: false, errors: ['safeBuildSchema returned null (see pm2 logs)'] };
      liveChecks.push({ type: 'LocalBusiness', page: '/business-directory/[id]', sampleAvailable: true, ...validation });
    } else {
      liveChecks.push({ type: 'LocalBusiness', page: '/business-directory/[id]', sampleAvailable: false, valid: false, errors: [] });
    }

    // Product (classifieds)
    const [sampleClassified] = await ctx.db
      .select({
        id: classifieds.id,
        title: classifieds.title,
        description: classifieds.description,
        photoUrls: classifieds.photoUrls,
        price: classifieds.price,
        status: classifieds.status,
        uaeArea: classifieds.uaeArea,
      })
      .from(classifieds)
      .limit(1);
    if (sampleClassified) {
      const result = safeBuildSchema(() =>
        buildProductSchema({ ...sampleClassified, posterName: null } as unknown as ClassifiedDetail, { average: null, count: 0, myRating: null })
      );
      const validation = result ? validateJsonLdSchema(result) : { valid: false, errors: ['safeBuildSchema returned null (see pm2 logs)'] };
      liveChecks.push({ type: 'Product', page: '/classifieds/[id]', sampleAvailable: true, ...validation });
    } else {
      liveChecks.push({ type: 'Product', page: '/classifieds/[id]', sampleAvailable: false, valid: false, errors: [] });
    }

    // Service — ServiceLike/ServiceProviderRef are plain structural
    // interfaces (see schema.ts), so this join needs no type assertion.
    const [sampleService] = await ctx.db
      .select({
        id: services.id,
        name: services.name,
        description: services.description,
        price: services.price,
        currency: services.currency,
        businessId: businesses.id,
        businessName: businesses.name,
      })
      .from(services)
      .innerJoin(businesses, eq(businesses.id, services.businessId))
      .limit(1);
    if (sampleService) {
      const result = safeBuildSchema(() => buildServiceSchema(sampleService, { id: sampleService.businessId, name: sampleService.businessName }));
      const validation = result ? validateJsonLdSchema(result) : { valid: false, errors: ['safeBuildSchema returned null (see pm2 logs)'] };
      liveChecks.push({ type: 'Service', page: '/business-directory/[id]/service/[serviceId]', sampleAvailable: true, ...validation });
    } else {
      liveChecks.push({ type: 'Service', page: '/business-directory/[id]/service/[serviceId]', sampleAvailable: false, valid: false, errors: [] });
    }

    // FAQPage — only an ANSWERED question counts as a real sample, same
    // gate `businesses.getQA` itself enforces.
    const sampleQa = await ctx.db
      .select({ id: businessQa.id, question: businessQa.question, answerText: businessQa.answerText, answeredAt: businessQa.answeredAt })
      .from(businessQa)
      .where(isNotNull(businessQa.answerText))
      .limit(1);
    if (sampleQa.length > 0) {
      const result = safeBuildSchema(() => buildFaqSchema(sampleQa));
      const validation = result ? validateJsonLdSchema(result) : { valid: false, errors: ['safeBuildSchema returned null (see pm2 logs)'] };
      liveChecks.push({ type: 'FAQPage', page: '/business-directory/[id]/qa', sampleAvailable: true, ...validation });
    } else {
      liveChecks.push({ type: 'FAQPage', page: '/business-directory/[id]/qa', sampleAvailable: false, valid: false, errors: [] });
    }

    // CollectionPage (industries) — up to 3 real featured businesses,
    // same shape `pages.getIndustryPage` itself selects.
    const [sampleIndustry] = await ctx.db.select({ id: industries.id, name: industries.name, description: industries.description }).from(industries).limit(1);
    if (sampleIndustry) {
      const featured = await ctx.db.select({ id: businesses.id, name: businesses.name }).from(businesses).limit(3);
      // Minimal real fields, same "deliberately not the full page
      // hydration" posture as the other live checks above — cast is
      // safe here since `buildIndustryCollectionSchema` only reads
      // `industry.name`/`.description` and `featuredBusinesses[].id`/
      // `.name`, all of which are real, non-fabricated values.
      const result = safeBuildSchema(() =>
        buildIndustryCollectionSchema({
          industry: sampleIndustry as unknown as Parameters<typeof buildIndustryCollectionSchema>[0]['industry'],
          featuredBusinesses: featured as unknown as Parameters<typeof buildIndustryCollectionSchema>[0]['featuredBusinesses'],
        })
      );
      const validation = result ? validateJsonLdSchema(result) : { valid: false, errors: ['safeBuildSchema returned null (see pm2 logs)'] };
      liveChecks.push({ type: 'CollectionPage', page: '/industries/[slug]', sampleAvailable: true, ...validation });
    } else {
      liveChecks.push({ type: 'CollectionPage', page: '/industries/[slug]', sampleAvailable: false, valid: false, errors: [] });
    }

    // SEO Phase 7.5 — Organization. Unlike every check above, this one
    // has no per-row "sampleAvailable" gate at all — it's homepage-level
    // site config (real `site_config:*` settings + the real `/logo.jpeg`
    // asset), not derived from any table that could have zero rows in
    // this environment's standing 0-data-post-migration state. It is
    // therefore always genuinely available, same as the homepage itself
    // always rendering it regardless of how many businesses/members/
    // etc. currently exist.
    {
      const [orgLogo, orgTagline, orgEmail, orgPhone] = await Promise.all([
        resolveContentImage('/logo.jpeg'),
        getSetting('site_config:tagline'),
        getSetting('site_config:contact_email'),
        getSetting('site_config:contact_phone'),
      ]);
      const result = safeBuildSchema(() =>
        buildOrganizationSchema({ logo: orgLogo, tagline: orgTagline, contactEmail: orgEmail || null, contactPhone: orgPhone || null })
      );
      const validation = result ? validateJsonLdSchema(result) : { valid: false, errors: ['safeBuildSchema returned null (see pm2 logs)'] };
      liveChecks.push({ type: 'Organization', page: '/', sampleAvailable: true, ...validation });
    }

    // SEO Phase 7.5 — JobPosting. Minimal real fields (same
    // "deliberately not the full page hydration" posture as every check
    // above); `companyBusinessId`/`companyBusinessLogoUrl` are hardcoded
    // `null` here (this audit doesn't re-run `getById`'s own real
    // business-name-match query — a structural smoke test doesn't need
    // it, and `buildJobPostingSchema` handles a null match gracefully,
    // same as a real job with no matching business would).
    const [sampleJob] = await ctx.db
      .select({
        id: jobs.id,
        title: jobs.title,
        company: jobs.company,
        area: jobs.area,
        employmentType: jobs.employmentType,
        remoteType: jobs.remoteType,
        description: jobs.description,
        salaryMin: jobs.salaryMin,
        salaryMax: jobs.salaryMax,
        salaryCurrency: jobs.salaryCurrency,
        salaryPeriod: jobs.salaryPeriod,
        salaryVisible: jobs.salaryVisible,
        createdAt: jobs.createdAt,
        expiresAt: jobs.expiresAt,
      })
      .from(jobs)
      .limit(1);
    if (sampleJob) {
      const result = safeBuildSchema(() =>
        buildJobPostingSchema({ ...sampleJob, companyBusinessId: null, companyBusinessLogoUrl: null } as unknown as JobDetail)
      );
      const validation = result ? validateJsonLdSchema(result) : { valid: false, errors: ['safeBuildSchema returned null (see pm2 logs)'] };
      liveChecks.push({ type: 'JobPosting', page: '/jobs/[id]', sampleAvailable: true, ...validation });
    } else {
      liveChecks.push({ type: 'JobPosting', page: '/jobs/[id]', sampleAvailable: false, valid: false, errors: [] });
    }

    // SEO Phase 7.5 — Event. Same real `organizerName` left-join
    // `events.getById` itself now performs (see events.ts), not a
    // fabricated/omitted stand-in.
    const [sampleEvent] = await ctx.db
      .select({
        id: events.id,
        title: events.title,
        description: events.description,
        startDate: events.startDate,
        endDate: events.endDate,
        eventType: events.eventType,
        venue: events.venue,
        address: events.address,
        city: events.city,
        country: events.country,
        virtualLink: events.virtualLink,
        organizerName: user.name,
      })
      .from(events)
      .leftJoin(user, eq(user.id, events.organizerId))
      .limit(1);
    if (sampleEvent) {
      const result = safeBuildSchema(() => buildEventSchema(sampleEvent as unknown as EventDetail, null));
      const validation = result ? validateJsonLdSchema(result) : { valid: false, errors: ['safeBuildSchema returned null (see pm2 logs)'] };
      liveChecks.push({ type: 'Event', page: '/events/[id]', sampleAvailable: true, ...validation });
    } else {
      liveChecks.push({ type: 'Event', page: '/events/[id]', sampleAvailable: false, valid: false, errors: [] });
    }

    // SEO Phase 7.5 — Person. Real `memberSkills`/`socialLinks` rows for
    // this same sample member (both real, per-member joins — empty
    // arrays are a real, valid state `buildPersonSchema` already
    // handles gracefully, same as a real member with no skills/social
    // links set would produce).
    const [sampleMember] = await ctx.db
      .select({
        id: members.id,
        name: members.name,
        photo: members.photo,
        occupation: members.occupation,
        company: members.company,
        email: members.email,
        phone: members.phone,
        uaeArea: members.uaeArea,
        bio: members.bio,
        profileHandle: members.profileHandle,
      })
      .from(members)
      .limit(1);
    if (sampleMember) {
      const [skillRows, socialRows] = await Promise.all([
        ctx.db.select({ name: skills.name }).from(memberSkills).innerJoin(skills, eq(memberSkills.skillId, skills.id)).where(eq(memberSkills.memberId, sampleMember.id)),
        ctx.db.select({ platform: socialLinks.platform, profileUrl: socialLinks.profileUrl }).from(socialLinks).where(eq(socialLinks.memberId, sampleMember.id)),
      ]);
      const result = safeBuildSchema(() =>
        buildPersonSchema({
          name: sampleMember.name,
          photoUrl: sampleMember.photo,
          occupation: sampleMember.occupation,
          company: sampleMember.company,
          email: sampleMember.email,
          phone: sampleMember.phone,
          uaeArea: sampleMember.uaeArea,
          summary: sampleMember.bio,
          skillNames: skillRows.map((s) => s.name),
          socialLinks: socialRows,
          profileUrl: `${getSiteUrl()}/${sampleMember.profileHandle ?? `directory/${sampleMember.id}`}`,
        })
      );
      const validation = result ? validateJsonLdSchema(result) : { valid: false, errors: ['safeBuildSchema returned null (see pm2 logs)'] };
      liveChecks.push({ type: 'Person', page: '/directory/[id]', sampleAvailable: true, ...validation });
    } else {
      liveChecks.push({ type: 'Person', page: '/directory/[id]', sampleAvailable: false, valid: false, errors: [] });
    }

    // SEO Phase 7.5 — BreadcrumbList. One real category row is enough to
    // prove the builder produces valid output — the exact ancestor
    // chain depth doesn't change what's structurally being validated
    // (every entry needs position/name/item, regardless of how many
    // entries there are).
    const [sampleCategory] = await ctx.db.select({ id: productCategories.id, name: productCategories.name, slug: productCategories.slug }).from(productCategories).limit(1);
    if (sampleCategory) {
      const siteUrl = getSiteUrl();
      const result = safeBuildSchema(() =>
        buildBreadcrumbSchema([
          { name: 'Business Directory', url: `${siteUrl}/business-directory` },
          { name: sampleCategory.name, url: `${siteUrl}/categories/${sampleCategory.slug}` },
        ])
      );
      const validation = result ? validateJsonLdSchema(result) : { valid: false, errors: ['safeBuildSchema returned null (see pm2 logs)'] };
      liveChecks.push({ type: 'BreadcrumbList', page: '/categories/[slug]', sampleAvailable: true, ...validation });
    } else {
      liveChecks.push({ type: 'BreadcrumbList', page: '/categories/[slug]', sampleAvailable: false, valid: false, errors: [] });
    }

    return {
      sourceAudit,
      sourceFlaggedCount: sourceAudit.filter((p) => p.hasAnyIssue).length,
      liveChecks,
      liveErrorCount: liveChecks.filter((c) => c.sampleAvailable && !c.valid).length,
    };
  }),

  // Registration Phase 4.4 task 3 — "shows all vault accesses across
  // platform." Never decrypts fileUrl (an admin auditing *who accessed
  // what, when* doesn't need the actual file, and decrypting 30 rows'
  // worth of documents just to render a table would be a needless extra
  // capability for this view to have). Batches owner-label and
  // accessing-user-label lookups into 2 queries total, same "don't do
  // N+1 lookups" discipline as runComplianceAudit above.
  auditVaultAccess: adminProcedure
    .input(z.object({ page: z.number().int().min(1).default(1) }))
    .query(async ({ ctx, input }) => {
      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select()
          .from(documentVault)
          .orderBy(desc(documentVault.uploadedAt))
          .limit(ADMIN_PAGE_SIZE)
          .offset((input.page - 1) * ADMIN_PAGE_SIZE),
        ctx.db.select({ total: count() }).from(documentVault),
      ]);

      const memberIds = rows.map((r) => r.memberId).filter((id): id is string => !!id);
      const businessIds = rows.map((r) => r.businessId).filter((id): id is string => !!id);
      const [memberRows, businessRows] = await Promise.all([
        memberIds.length ? ctx.db.select({ id: members.id, name: members.name }).from(members).where(inArray(members.id, memberIds)) : [],
        businessIds.length ? ctx.db.select({ id: businesses.id, name: businesses.name }).from(businesses).where(inArray(businesses.id, businessIds)) : [],
      ]);
      const memberNameById = new Map(memberRows.map((m) => [m.id, m.name]));
      const businessNameById = new Map(businessRows.map((b) => [b.id, b.name]));

      const accessingUserIds = Array.from(new Set(rows.flatMap((r) => r.accessLog.map((entry) => entry.userId))));
      const userRows = accessingUserIds.length
        ? await ctx.db.select({ id: user.id, name: user.name, email: user.email }).from(user).where(inArray(user.id, accessingUserIds))
        : [];
      const userLabelById = new Map(userRows.map((u) => [u.id, u.name || u.email]));

      const items = rows.map((row) => ({
        id: row.id,
        documentType: row.documentType,
        ownerKind: row.memberId ? ('member' as const) : ('business' as const),
        ownerLabel: row.memberId ? (memberNameById.get(row.memberId) ?? 'Unknown member') : (businessNameById.get(row.businessId!) ?? 'Unknown business'),
        uploadedAt: row.uploadedAt,
        expiresAt: row.expiresAt,
        accessLog: row.accessLog.map((entry) => ({ ...entry, userLabel: userLabelById.get(entry.userId) ?? entry.userId })),
      }));

      const total = totalRows[0]?.total ?? 0;
      return {
        items,
        page: input.page,
        pageSize: ADMIN_PAGE_SIZE,
        total,
        totalPages: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)),
      };
    }),

  // Registration Phase 7.3 task 1 — "creates users + members" is
  // implemented as members-only, no linked Better Auth account.
  // Bulk-manufacturing real login credentials for people who never
  // signed themselves up isn't something to default into silently — the
  // user was asked directly and chose members-only, same "admin-curated,
  // unclaimed directory row" shape `members.userId` (nullable) already
  // supports and the legacy Mongo migration itself used. See BLOCKERS.md.
  //
  // "No partial imports" (task 3) — every row is validated first; if
  // any row has a real error, nothing is written at all (a `duplicate`
  // row doesn't count as an error and doesn't block the rest). The
  // actual inserts run inside one `db.transaction`, not a request-level
  // loop, so a failure partway through a "no errors reported" batch
  // still can't leave a partial result.
  bulkImportMembers: adminProcedure
    .input(z.object({ rows: z.array(z.record(z.string(), z.string())).min(1).max(MAX_IMPORT_ROWS) }))
    .mutation(async ({ ctx, input }) => {
      const candidateEmails = input.rows.map((r) => r.email?.trim().toLowerCase()).filter((e): e is string => !!e && EMAIL_REGEX.test(e));
      const existingRows = candidateEmails.length
        ? await ctx.db.select({ email: members.email }).from(members).where(inArray(members.email, candidateEmails))
        : [];
      const existingEmails = new Set(existingRows.map((r) => r.email?.toLowerCase()).filter((e): e is string => !!e));

      const seenInFile = new Set<string>();
      const validData: { name: string; email: string; phone?: string; careerLevel?: string; uaeArea?: string }[] = [];
      const results: RowOutcome[] = input.rows.map((raw, i) => {
        const rowNumber = i + 1;
        const { outcome, data } = validateMemberRow(raw, rowNumber);
        if (outcome) return outcome;

        if (existingEmails.has(data.email) || seenInFile.has(data.email)) {
          return { row: rowNumber, status: 'duplicate', errors: ['email already exists'] };
        }
        seenInFile.add(data.email);
        validData.push(data);
        return { row: rowNumber, status: 'valid', errors: [] };
      });

      const failed = results.filter((r) => r.status === 'error').length;
      const duplicates = results.filter((r) => r.status === 'duplicate').length;

      if (failed > 0) {
        return { imported: false, created: 0, failed, duplicates, results };
      }

      if (validData.length > 0) {
        await ctx.db.transaction(async (tx) => {
          for (const row of validData) {
            await tx.insert(members).values({
              name: row.name,
              email: row.email,
              phone: row.phone ?? null,
              careerLevel: (row.careerLevel as (typeof CAREER_LEVEL_VALUES)[number] | undefined) ?? null,
              uaeArea: (row.uaeArea as (typeof UAE_AREA_VALUES)[number] | undefined) ?? null,
            });
          }
        });
      }

      return { imported: true, created: validData.length, failed: 0, duplicates, results };
    }),

  // No natural per-row identity to dedupe businesses against (unlike
  // members' email) — `name` (case-insensitive, both against existing
  // rows and within the file) is the stand-in. Same all-or-nothing shape
  // as bulkImportMembers above.
  bulkImportBusinesses: adminProcedure
    .input(z.object({ rows: z.array(z.record(z.string(), z.string())).min(1).max(MAX_IMPORT_ROWS) }))
    .mutation(async ({ ctx, input }) => {
      // Note: passing a JS array straight into a `sql` template's ANY(...)
      // does NOT produce a Postgres array literal via postgres-js — it
      // expands into separate positional parameters, and `ANY($1, $2)`
      // is a syntax error ("op ANY/ALL (array) requires array on right
      // side"), a real bug caught during this phase's own live
      // verification. An OR-chain of individual case-insensitive equality
      // checks sidesteps the array-literal question entirely (and avoids
      // ILIKE's wildcard-injection risk if a real business name ever
      // contains a literal `%`/`_`). See BLOCKERS.md.
      const candidateNames = input.rows.map((r) => r.name?.trim().toLowerCase()).filter((n): n is string => !!n);
      const existingRows = candidateNames.length
        ? await ctx.db
            .select({ name: businesses.name })
            .from(businesses)
            .where(or(...candidateNames.map((n) => eq(sql`lower(${businesses.name})`, n))))
        : [];
      const existingNames = new Set(existingRows.map((r) => r.name.toLowerCase()));

      const seenInFile = new Set<string>();
      const validData: { name: string; phone?: string; category?: string; area?: string; businessHours?: string }[] = [];
      const results: RowOutcome[] = input.rows.map((raw, i) => {
        const rowNumber = i + 1;
        const { outcome, data } = validateBusinessRow(raw, rowNumber);
        if (outcome) return outcome;

        const nameKey = data.name.toLowerCase();
        if (existingNames.has(nameKey) || seenInFile.has(nameKey)) {
          return { row: rowNumber, status: 'duplicate', errors: ['a business with this name already exists'] };
        }
        seenInFile.add(nameKey);
        validData.push(data);
        return { row: rowNumber, status: 'valid', errors: [] };
      });

      const failed = results.filter((r) => r.status === 'error').length;
      const duplicates = results.filter((r) => r.status === 'duplicate').length;

      if (failed > 0) {
        return { imported: false, created: 0, failed, duplicates, results };
      }

      if (validData.length > 0) {
        await ctx.db.transaction(async (tx) => {
          for (const row of validData) {
            await tx.insert(businesses).values({
              name: row.name,
              phone: row.phone ?? null,
              category: (row.category as (typeof BUSINESS_CATEGORY_VALUES)[number] | undefined) ?? 'other',
              area: row.area ?? null,
              businessHours: row.businessHours ?? null,
              status: 'draft',
            });
          }
        });
      }

      return { imported: true, created: validData.length, failed: 0, duplicates, results };
    }),

  // Optimization Phase 3 task 5 — "log cache hit/miss rates ... target
  // 70%+ hit rate on search." The literal monitoring surface: reads the
  // per-namespace Redis counters `getOrSetCache`/`cachedProcedure`
  // maintain on every call, across this app's real running process —
  // not a synthetic/derived number. `hitRate` is `null` (not `0`) for a
  // namespace with zero calls yet, so an idle namespace can't be
  // misread as "0% hit rate."
  getCacheStats: adminProcedure.query(async () => {
    const namespaces = ['classifieds:search', 'classifieds:trending', 'discovery:recommendations'] as const;
    const stats = await Promise.all(namespaces.map((namespace) => getCacheStats(namespace)));
    return namespaces.reduce(
      (acc, namespace, i) => {
        acc[namespace] = stats[i];
        return acc;
      },
      {} as Record<(typeof namespaces)[number], Awaited<ReturnType<typeof getCacheStats>>>
    );
  }),

  // Business Directory Phase 1.2 task 3/4 — pending + flagged only (an
  // approved/rejected review has already left the moderation queue by
  // definition); sorted risk-first so the reviews most likely to need
  // action surface at the top of the page, same intent as Classifieds
  // Phase 9.3's admin risk-score sort.
  getModeratedReviews: adminProcedure
    .input(z.object({ page: z.number().int().min(1).default(1) }))
    .query(async ({ ctx, input }) => {
      const where = or(eq(businessReviews.moderationStatus, 'pending'), eq(businessReviews.moderationStatus, 'flagged'));

      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select({
            review: businessReviews,
            businessName: businesses.name,
            reviewerName: user.name,
          })
          .from(businessReviews)
          .innerJoin(businesses, eq(businesses.id, businessReviews.businessId))
          .innerJoin(user, eq(user.id, businessReviews.reviewerId))
          .where(where)
          .orderBy(desc(businessReviews.riskScore), desc(businessReviews.createdAt))
          .limit(ADMIN_PAGE_SIZE)
          .offset((input.page - 1) * ADMIN_PAGE_SIZE),
        ctx.db.select({ total: count() }).from(businessReviews).where(where),
      ]);

      const total = totalRows[0]?.total ?? 0;
      return {
        items: rows.map((r) => ({ ...r.review, businessName: r.businessName, reviewerName: r.reviewerName })),
        page: input.page,
        pageSize: ADMIN_PAGE_SIZE,
        total,
        totalPages: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)),
      };
    }),

  // `notes`/`flaggedReason` are both optional so a plain one-click
  // approve/reject (task 4's batch actions) doesn't require typing
  // anything — omitting `notes` leaves the auto-detection trail from
  // submitReview intact instead of blanking it.
  approveReview: adminProcedure
    .input(z.object({ id: z.string().uuid(), notes: z.string().trim().max(1000).optional() }))
    .mutation(async ({ ctx, input }) => {
      const [updated] = await ctx.db
        .update(businessReviews)
        .set({ moderationStatus: 'approved', moderationNotes: input.notes, reviewedByAdminId: ctx.userId, reviewedAt: new Date() })
        .where(eq(businessReviews.id, input.id))
        .returning();
      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Review not found' });
      return updated;
    }),

  rejectReview: adminProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        notes: z.string().trim().max(1000).optional(),
        flaggedReason: z.enum(REVIEW_FLAGGED_REASON_VALUES).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [updated] = await ctx.db
        .update(businessReviews)
        .set({
          moderationStatus: 'rejected',
          moderationNotes: input.notes,
          flaggedReason: input.flaggedReason,
          reviewedByAdminId: ctx.userId,
          reviewedAt: new Date(),
        })
        .where(eq(businessReviews.id, input.id))
        .returning();
      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Review not found' });
      return updated;
    }),

  // Business Directory Phase 12.1 task 2 -- "/admin/featured-businesses
  // shows management interface." Reconciled "select business + feature
  // type + duration" into this app's own real fields
  // (businessId/featuredType/startDate/endDate), plus `categoryId`
  // (required only for `'category_page'`, see featured-businesses.ts's
  // own header comment for why it exists at all).
  adminListFeaturedBusinesses: adminProcedure.query(async ({ ctx }) => {
    return ctx.db
      .select({
        id: featuredBusinesses.id,
        businessId: featuredBusinesses.businessId,
        businessName: businesses.name,
        featuredType: featuredBusinesses.featuredType,
        categoryId: featuredBusinesses.categoryId,
        categoryName: productCategories.name,
        startDate: featuredBusinesses.startDate,
        endDate: featuredBusinesses.endDate,
        isActive: featuredBusinesses.isActive,
        createdAt: featuredBusinesses.createdAt,
      })
      .from(featuredBusinesses)
      .innerJoin(businesses, eq(businesses.id, featuredBusinesses.businessId))
      .leftJoin(productCategories, eq(productCategories.id, featuredBusinesses.categoryId))
      .orderBy(desc(featuredBusinesses.createdAt));
  }),

  adminCreateFeaturedBusiness: adminProcedure
    .input(
      z.object({
        businessId: z.string().uuid(),
        featuredType: z.enum(FEATURED_TYPE_VALUES),
        categoryId: z.string().uuid().optional(),
        startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
        endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (input.featuredType === 'category_page' && !input.categoryId) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Select a category for a Category Page feature.' });
      }
      if (input.featuredType !== 'category_page' && input.categoryId) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Category only applies to Category Page features.' });
      }

      const startDate = new Date(`${input.startDate}T00:00:00Z`);
      const endDate = new Date(`${input.endDate}T23:59:59Z`);
      if (endDate < startDate) throw new TRPCError({ code: 'BAD_REQUEST', message: 'End date must be on or after the start date.' });

      const [business] = await ctx.db.select({ id: businesses.id }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });

      if (input.categoryId) {
        const [category] = await ctx.db.select({ id: productCategories.id }).from(productCategories).where(eq(productCategories.id, input.categoryId)).limit(1);
        if (!category) throw new TRPCError({ code: 'NOT_FOUND', message: 'Category not found' });
      }

      // Task 1's own "limit 5-10 featured per type" -- capped at the
      // generous end of that range. Scoped per category for
      // `'category_page'` rows (one shared cap across the whole
      // taxonomy would make it far too restrictive for real use) and
      // per-type otherwise. Counts active rows only -- a paused/
      // expired slot doesn't block a fresh one from taking its place.
      const capConditions = [eq(featuredBusinesses.featuredType, input.featuredType), eq(featuredBusinesses.isActive, true)];
      if (input.categoryId) capConditions.push(eq(featuredBusinesses.categoryId, input.categoryId));
      const [{ total }] = await ctx.db.select({ total: count() }).from(featuredBusinesses).where(and(...capConditions));
      if (total >= MAX_FEATURED_PER_TYPE) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `Already at the limit of ${MAX_FEATURED_PER_TYPE} active features for this ${input.categoryId ? 'category' : 'placement'}.`,
        });
      }

      const [created] = await ctx.db
        .insert(featuredBusinesses)
        .values({ businessId: input.businessId, featuredType: input.featuredType, categoryId: input.categoryId ?? null, startDate, endDate })
        .returning();
      return created;
    }),

  // A single boolean flip (pause/resume), same "toggle, don't rebuild
  // the whole row" shape as `admin.setAddressVerification` elsewhere in
  // this router -- the admin UI's own "Active"/"Paused" switch per row,
  // not a general edit-dates form (out of this phase's own scope).
  adminToggleFeaturedBusiness: adminProcedure
    .input(z.object({ id: z.string().uuid(), isActive: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const [updated] = await ctx.db.update(featuredBusinesses).set({ isActive: input.isActive }).where(eq(featuredBusinesses.id, input.id)).returning();
      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Feature not found' });
      return updated;
    }),

  adminDeleteFeaturedBusiness: adminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [deleted] = await ctx.db.delete(featuredBusinesses).where(eq(featuredBusinesses.id, input.id)).returning({ id: featuredBusinesses.id });
      if (!deleted) throw new TRPCError({ code: 'NOT_FOUND', message: 'Feature not found' });
      return { id: deleted.id };
    }),

  // Profile Enhancement Phase 1.5 task 4 — reads the persisted
  // profile_engagement_metrics snapshot (kept fresh by
  // member.getEngagementMetrics on individual self-service views and
  // the weekly re-engagement sweep for everyone else) rather than
  // recomputing live for every member on every admin page load, which
  // would mean N live DB aggregate queries per row for a list view. See
  // BLOCKERS.md.
  getChurnRiskMembers: adminProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select({
        memberId: members.id,
        name: members.name,
        email: user.email,
        engagementScore: profileEngagementMetrics.engagementScore,
        churnRisk: profileEngagementMetrics.churnRisk,
        lastLogin: profileEngagementMetrics.lastLogin,
        profileViews30d: profileEngagementMetrics.profileViews30d,
        conversationsStarted: profileEngagementMetrics.conversationsStarted,
        jobsApplied: profileEngagementMetrics.jobsApplied,
        classifiedsViews: profileEngagementMetrics.classifiedsViews,
        updatedAt: profileEngagementMetrics.updatedAt,
      })
      .from(profileEngagementMetrics)
      .innerJoin(members, eq(members.id, profileEngagementMetrics.memberId))
      .leftJoin(user, eq(user.id, members.userId))
      .where(inArray(profileEngagementMetrics.churnRisk, ['medium', 'high']))
      .orderBy(desc(sql`case ${profileEngagementMetrics.churnRisk} when 'high' then 2 when 'medium' then 1 else 0 end`), profileEngagementMetrics.engagementScore);

    return rows;
  }),

  // Engagement Phase 5, re-prompted — the curation lever for
  // feed.getFeaturedAchievements. Re-decidable regardless of current
  // state (same "no separate undo action" posture as reviewVerification/
  // verifyBusiness elsewhere in this router).
  markAchievementFeatured: adminProcedure
    .input(z.object({ achievementId: z.string().uuid(), featured: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const [row] = await ctx.db.update(achievementMilestones).set({ isFeatured: input.featured }).where(eq(achievementMilestones.id, input.achievementId)).returning({ id: achievementMilestones.id });
      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Achievement not found' });
      return { success: true };
    }),

  // Dynamic Profession/Role Management — admin CRUD for the `professions`
  // catalog (see src/server/db/schema/professions.ts for why this is a
  // distinct concept from `members.professionalRole`). Excludes
  // soft-deleted rows (deletedAt IS NULL), same convention as
  // skill_endorsements/notifications elsewhere in this router's schema.
  // No pagination — this is small, admin-curated reference data, same
  // posture as `industries`/`product_categories` elsewhere in this file.
  getProfessions: adminProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select()
      .from(professions)
      .where(isNull(professions.deletedAt))
      .orderBy(asc(professions.category), asc(professions.name));
    return { professions: rows };
  }),

  createProfession: adminProcedure
    .input(
      z.object({
        name: z.string().trim().min(1).max(150),
        description: z.string().trim().max(2000).optional(),
        icon: z.string().trim().max(50).optional(),
        category: z.enum(PROFESSION_CATEGORY_VALUES),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [created] = await ctx.db
        .insert(professions)
        .values({
          name: input.name,
          description: input.description || null,
          icon: input.icon || null,
          category: input.category,
        })
        .returning({ id: professions.id });
      return { success: true, profession_id: created.id };
    }),

  updateProfession: adminProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        updates: z.object({
          name: z.string().trim().min(1).max(150).optional(),
          description: z.string().trim().max(2000).nullable().optional(),
          icon: z.string().trim().max(50).nullable().optional(),
          category: z.enum(PROFESSION_CATEGORY_VALUES).optional(),
          isActive: z.boolean().optional(),
        }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const patch = {
        ...(input.updates.name !== undefined ? { name: input.updates.name } : {}),
        ...(input.updates.description !== undefined ? { description: input.updates.description } : {}),
        ...(input.updates.icon !== undefined ? { icon: input.updates.icon } : {}),
        ...(input.updates.category !== undefined ? { category: input.updates.category } : {}),
        ...(input.updates.isActive !== undefined ? { isActive: input.updates.isActive } : {}),
      };
      const [updated] = await ctx.db
        .update(professions)
        .set(patch)
        .where(and(eq(professions.id, input.id), isNull(professions.deletedAt)))
        .returning({ id: professions.id });
      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Profession not found' });
      return { success: true };
    }),

  // Soft delete — sets deletedAt rather than removing the row, so a
  // member row that already references this profession (members.
  // professionId) keeps its FK intact instead of being force-nulled by
  // a hard DELETE's ON DELETE SET NULL the moment an admin removes a
  // profession from the picker list.
  deleteProfession: adminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [deleted] = await ctx.db
        .update(professions)
        .set({ deletedAt: new Date(), isActive: false })
        .where(and(eq(professions.id, input.id), isNull(professions.deletedAt)))
        .returning({ id: professions.id });
      if (!deleted) throw new TRPCError({ code: 'NOT_FOUND', message: 'Profession not found' });
      return { success: true };
    }),

  // Single-row and bulk toggle both go through this one procedure — the
  // admin UI's bulk activate/deactivate action simply calls it once per
  // selected id (small, admin-curated table; no dedicated bulk
  // procedure needed for this task's own fixed 5-procedure spec).
  toggleProfessionActive: adminProcedure
    .input(z.object({ id: z.string().uuid(), isActive: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const [updated] = await ctx.db
        .update(professions)
        .set({ isActive: input.isActive })
        .where(and(eq(professions.id, input.id), isNull(professions.deletedAt)))
        .returning({ id: professions.id });
      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Profession not found' });
      return { success: true };
    }),
});
