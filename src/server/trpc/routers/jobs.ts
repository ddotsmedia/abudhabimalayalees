import { stripTags } from '@/lib/strip-tags';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, count, desc, eq, gte, ilike, isNotNull, isNull, ne, or, sql } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure, protectedProcedure, adminProcedure } from '@/server/trpc/trpc';
import { jobs, businesses, members, jobApplicationClicks, jobApplications, jobReports, jobAlerts, networkProfiles } from '@/server/db/schema';
import {
  JOB_TYPE_VALUES,
  JOB_REMOTE_VALUES,
  JOB_EXPERIENCE_LEVEL_VALUES,
  jobSalaryPeriodEnum,
  jobApplyMethodEnum,
  jobStatusEnum,
} from '@/server/db/schema/enums';
import { awardBadgesForUser } from '@/lib/badges/award-engine';
import { checkFirstJobApplicationAchievement, checkJobPostedAchievement } from '@/lib/achievements';
import { resolveRichTextFields } from '@/lib/sanitize-html';
import { deleteJobFromIndex } from '@/lib/algolia';
import { logSearchAnalytics } from '@/lib/search-analytics';
import { httpUrlSchema } from '@/lib/http-url';
import { checkRateLimit, formatRetryAfter } from '@/lib/rate-limit';
import { normalizeUaeMobile } from '@/lib/uae-phone';
import { sendNotification } from '@/lib/notifications';
import { enforceAiRateLimit } from '@/lib/ai-rate-limit';
import { extractJob } from '@/lib/ai/job-extractor';

const PAGE_SIZE = 12;
const ADMIN_PAGE_SIZE = 30;
// Spam control on public posting (REGISTRATION-AUDIT job-posting :: f). Per user,
// hourly. Admins are not exempt on purpose: a compromised admin account is a
// spam vector too, so theirs is only set higher.
const CREATE_LIMIT = 5;
const CREATE_WINDOW_SECONDS = 60 * 60;
const ADMIN_CREATE_LIMIT = 40;
/** A job without a closing date stops showing after this long. */
const DEFAULT_OPEN_DAYS = 60;

const uaeMobile = z.string().trim().max(30).transform((v, c) => {
  const n = normalizeUaeMobile(v);
  if (n) return n;
  c.addIssue({ code: 'custom', message: 'Enter a UAE mobile number, like 050 123 4567.' });
  return z.NEVER;
});

async function limit(key: string, max: number) {
  const r = await checkRateLimit(`jobs:${key}`, max, CREATE_WINDOW_SECONDS);
  if (!r.allowed) throw new TRPCError({ code: 'TOO_MANY_REQUESTS', message: `Please try again in about ${formatRetryAfter(r.retryAfterSeconds)}.` });
}

// Same contactInfoVisible pattern as Phase 3/4 (members/businesses) — the
// contact-sensitive field here is applyEmail (legacy Job.js has no
// phone/whatsapp field at all; see BLOCKERS.md Phase 5).
function toDetail(row: typeof jobs.$inferSelect, isAuthed: boolean) {
  if (isAuthed) return { ...row, contactInfoVisible: true as const };
  return { ...row, applyEmail: null, applyPhone: null, contactInfoVisible: false as const };
}

const notExpired = or(isNull(jobs.expiresAt), gte(jobs.expiresAt, new Date()));

export const jobsRouter = createTRPCRouter({
  list: publicProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        search: z.string().trim().max(100).optional(),
        industry: z.string().trim().max(80).optional(),
        area: z.string().trim().max(120).optional(),
        employmentType: z.enum(JOB_TYPE_VALUES).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const conditions = [eq(jobs.status, 'published'), notExpired!];
      if (input.employmentType) conditions.push(eq(jobs.employmentType, input.employmentType));
      if (input.industry) conditions.push(ilike(jobs.industry, `%${input.industry}%`));
      if (input.area) conditions.push(ilike(jobs.area, `%${input.area}%`));
      if (input.search) {
        const term = `%${input.search}%`;
        conditions.push(
          or(ilike(jobs.title, term), ilike(jobs.company, term), ilike(jobs.description, term))!
        );
      }
      const where = and(...conditions);

      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select({
            id: jobs.id,
            title: jobs.title,
            company: jobs.company,
            area: jobs.area,
            employmentType: jobs.employmentType,
            remoteType: jobs.remoteType,
            industry: jobs.industry,
            salaryMin: jobs.salaryMin,
            salaryMax: jobs.salaryMax,
            salaryCurrency: jobs.salaryCurrency,
            salaryPeriod: jobs.salaryPeriod,
            salaryVisible: jobs.salaryVisible,
            createdAt: jobs.createdAt,
          })
          .from(jobs)
          .where(where)
          .orderBy(desc(jobs.createdAt))
          .limit(PAGE_SIZE)
          .offset((input.page - 1) * PAGE_SIZE),
        ctx.db.select({ total: count() }).from(jobs).where(where),
      ]);

      const total = totalRows[0]?.total ?? 0;
      // Algolia Search Engine (BLOCKERS.md #248) — logs every real
      // free-text search through this app's own native jobs.list path
      // (not every bare browse/filter-only call) into the new
      // search_analytics_log table, including zero-result ones.
      if (input.search) {
        void logSearchAnalytics(ctx.db, 'job', input.search, total);
      }
      return {
        items: rows,
        page: input.page,
        pageSize: PAGE_SIZE,
        total,
        totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
      };
    }),

  getById: publicProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select()
        .from(jobs)
        .where(eq(jobs.id, input.id))
        .limit(1);

      // The person who posted it, and admins, can also open a job that is waiting or closed.
      const isPublic = row?.status === 'published' && (!row.expiresAt || row.expiresAt > new Date());
      const isOwnerOrAdmin = !!row && !!ctx.userId && (row.posterId === ctx.userId || ctx.session?.user?.role === 'admin');
      if (!row || (!isPublic && !isOwnerOrAdmin)) throw new TRPCError({ code: 'NOT_FOUND', message: 'Job not found' });

      // views is display-only, no dedup/rate-limit — matches legacy's plain counter.
      await ctx.db
        .update(jobs)
        .set({ views: sql`${jobs.views} + 1` })
        .where(eq(jobs.id, input.id));

      // SEO Phase 5.3 task 1 — "jobs link to company profile." `jobs.company`
      // is free text (no FK to `businesses` — this board predates any real
      // business relationship, and most posted jobs have no matching
      // registered business at all), so this is a best-effort exact match
      // after trim + collapse-whitespace + lowercase, same normalization
      // `admin.getNapAudit`'s own duplicate-name heuristic already uses —
      // deliberately not a fuzzy/similarity match, same "simplest real,
      // checkable heuristic" reasoning as that audit. No match just means
      // no link (graceful degrade, not an error) — most jobs will have none.
      const normalizedCompany = row.company.trim().replace(/\s+/g, ' ').toLowerCase();
      // SEO Phase 7.5 — `logoUrl` added to this same existing, already-
      // real name-match select (not a second query) so
      // `buildJobPostingSchema`'s own `hiringOrganization.logo` has a
      // real logo when a matched business has one, instead of falling
      // back to a fabricated/generic site logo standing in for a
      // specific unverified employer.
      const [matchedBusiness] = await ctx.db
        .select({ id: businesses.id, logoUrl: businesses.logoUrl })
        .from(businesses)
        .where(and(eq(businesses.status, 'published'), sql`lower(regexp_replace(trim(${businesses.name}), '\\s+', ' ', 'g')) = ${normalizedCompany}`))
        .limit(1);

      return {
        ...toDetail(row, !!ctx.session?.user),
        isMine: row.posterId === ctx.userId,
        companyBusinessId: matchedBusiness?.id ?? null,
        companyBusinessLogoUrl: matchedBusiness?.logoUrl ?? null,
      };
    }),

  // Reads a pasted job message with AI. `job` is null when AI is off or fails; the page then uses its own rules.
  readMessage: protectedProcedure.input(z.object({ message: z.string().trim().min(10).max(5000) })).mutation(async ({ ctx, input }) => {
    await enforceAiRateLimit('job-fill', ctx.userId);
    // The free plan is shared by everyone, so one person gets a few reads a day.
    const day = await checkRateLimit(`ai:job-fill:day:${ctx.userId}`, ctx.session?.user?.role === 'admin' ? 50 : 5, 24 * 60 * 60);
    if (!day.allowed) return { job: null };
    return { job: await extractJob(input.message) };
  }),

  create: protectedProcedure
    .input(
      z.object({
        title: z.string().max(1200).transform(stripTags).pipe(z.string().trim().min(2).max(200)),
        company: z.string().max(1200).transform(stripTags).pipe(z.string().trim().min(2).max(200)),
        area: z.string().trim().min(1).max(120).default('Abu Dhabi'),
        employmentType: z.enum(JOB_TYPE_VALUES).default('full_time'),
        remoteType: z.enum(JOB_REMOTE_VALUES).default('onsite'),
        industry: z.string().trim().max(80).optional(),
        experienceLevel: z.enum(JOB_EXPERIENCE_LEVEL_VALUES).default('any'),
        skills: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
        description: z.string().max(9000).transform(stripTags).pipe(z.string().trim().min(20).max(8000)),
        // PWA & Rich Text Phase 3 — same optional/additive/authoritative-
        // when-present contract as businesses.ts's own `descriptionHtml`.
        descriptionHtml: z.string().max(20000).optional(),
        salaryMin: z.number().int().min(0).optional(),
        salaryMax: z.number().int().min(0).optional(),
        salaryCurrency: z.enum(['AED', 'USD', 'INR']).default('AED'),
        salaryPeriod: z.enum(['hour', 'month', 'year']).default('month'),
        salaryVisible: z.boolean().default(false),
        applyMethod: z.enum(jobApplyMethodEnum.enumValues).default('internal'),
        applyPhone: uaeMobile.optional(),
        applyEmail: z.string().trim().email().optional(),
        applyUrl: httpUrlSchema.optional(),
        expiresAt: z.string().datetime().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (input.applyMethod === 'phone' && !input.applyPhone) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Add the number applicants should contact.' });
      // An admin is the approver, so their job is published at once. They still have a limit, a higher one.
      const isAdmin = ctx.session?.user?.role === 'admin';
      const rateLimit = await checkRateLimit(`jobs:create:user:${ctx.userId}`, isAdmin ? ADMIN_CREATE_LIMIT : CREATE_LIMIT, CREATE_WINDOW_SECONDS);
      if (!rateLimit.allowed) {
        throw new TRPCError({
          code: 'TOO_MANY_REQUESTS',
          message: `You've posted the maximum number of jobs for now. Please try again in about ${formatRetryAfter(rateLimit.retryAfterSeconds)}.`,
        });
      }

      const { plain: descriptionPlain, html: descriptionHtml } = resolveRichTextFields(input.description, input.descriptionHtml, 8000);

      const [created] = await ctx.db
        .insert(jobs)
        .values({
          posterId: ctx.userId,
          status: isAdmin ? 'published' : 'draft', // others wait for an admin
          title: input.title,
          company: input.company,
          area: input.area,
          employmentType: input.employmentType,
          remoteType: input.remoteType,
          industry: input.industry ?? null,
          experienceLevel: input.experienceLevel,
          skills: input.skills ?? null,
          description: descriptionPlain ?? input.description,
          descriptionHtml,
          salaryMin: input.salaryMin ?? null,
          salaryMax: input.salaryMax ?? null,
          salaryCurrency: input.salaryCurrency,
          salaryPeriod: input.salaryPeriod,
          salaryVisible: input.salaryVisible,
          applyMethod: input.applyMethod,
          applyEmail: input.applyEmail ?? null,
          applyUrl: input.applyUrl ?? null,
          applyPhone: input.applyPhone ?? null,
          expiresAt: input.expiresAt ? new Date(input.expiresAt) : new Date(Date.now() + DEFAULT_OPEN_DAYS * 86_400_000),
        })
        .returning({ id: jobs.id });

      // Profile Enhancement Phase 2.6 — "Job Poster".
      await awardBadgesForUser(ctx.db, ctx.userId);
      // Admin Panel V2 Phase 1A — "Job Posted" achievement, same
      // resolve-member-then-check shape as businesses.ts's
      // checkBusinessListedAchievement call site.
      const [posterMember] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
      if (posterMember) await checkJobPostedAchievement(ctx.db, posterMember.id);
      return created;
    }),

  // Dashboard-backing (Phase: User Dashboard) — every status, not just
  // published, so the owner sees their own draft/closed/expired posts
  // too. Scoped to ctx.userId with no id input at all, so there's no
  // id-guessing surface here the way there is on update/delete.
  myListings: protectedProcedure.query(async ({ ctx }) => {
    return ctx.db
      .select()
      .from(jobs)
      .where(eq(jobs.posterId, ctx.userId))
      .orderBy(desc(jobs.createdAt))
      .limit(50);
  }),

  // Owner-editable content fields — same ownership WHERE-clause pattern
  // as classifieds' owner update/delete (id AND posterId=ctx.userId,
  // NOT_FOUND on mismatch, not FORBIDDEN, so a non-owner can't use the
  // error type to probe which ids exist). `status` deliberately left out
  // — the brief only asked for edit/delete on job posts, no owner-facing
  // status change (unlike classifieds' explicit markSold); status stays
  // admin-only for jobs. See BLOCKERS.md.
  update: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        title: z.string().max(1200).transform(stripTags).pipe(z.string().trim().min(2).max(200)).optional(),
        company: z.string().max(1200).transform(stripTags).pipe(z.string().trim().min(2).max(200)).optional(),
        area: z.string().trim().min(1).max(120).optional(),
        employmentType: z.enum(JOB_TYPE_VALUES).optional(),
        remoteType: z.enum(JOB_REMOTE_VALUES).optional(),
        industry: z.string().trim().max(80).nullable().optional(),
        experienceLevel: z.enum(JOB_EXPERIENCE_LEVEL_VALUES).optional(),
        skills: z.array(z.string().trim().min(1).max(40)).max(20).nullable().optional(),
        description: z.string().max(9000).transform(stripTags).pipe(z.string().trim().min(20).max(8000)).optional(),
        // PWA & Rich Text Phase 3 — same "only touched when actually
        // sent" patch semantics as businesses.updateMyBusiness's own
        // `descriptionHtml` handling below.
        descriptionHtml: z.string().max(20000).optional(),
        salaryMin: z.number().int().min(0).nullable().optional(),
        salaryMax: z.number().int().min(0).nullable().optional(),
        salaryVisible: z.boolean().optional(),
        applyMethod: z.enum(jobApplyMethodEnum.enumValues).optional(),
        applyEmail: z.string().trim().email().nullable().optional(),
        applyUrl: httpUrlSchema.nullable().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, description, descriptionHtml, ...patch } = input;

      const richTextPatch: { description?: string; descriptionHtml?: string | null } = {};
      if (descriptionHtml !== undefined) {
        const resolved = resolveRichTextFields(description, descriptionHtml, 8000);
        richTextPatch.description = resolved.plain ?? description;
        richTextPatch.descriptionHtml = resolved.html;
      } else if (description !== undefined) {
        richTextPatch.description = description;
      }

      const [updated] = await ctx.db
        .update(jobs)
        // A changed job is checked again before it is public.
        .set({ ...patch, ...richTextPatch, status: 'draft', updatedAt: new Date() })
        .where(and(eq(jobs.id, id), eq(jobs.posterId, ctx.userId)))
        .returning();

      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Job not found' });
      void deleteJobFromIndex(updated.id);
      return updated;
    }),

  // Owner-only delete.
  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [deleted] = await ctx.db
        .delete(jobs)
        .where(and(eq(jobs.id, input.id), eq(jobs.posterId, ctx.userId)))
        .returning({ id: jobs.id });

      if (!deleted) throw new TRPCError({ code: 'NOT_FOUND', message: 'Job not found' });
      void deleteJobFromIndex(input.id);
      return deleted;
    }),

  // Admin-only — role==='admin' enforced by adminProcedure itself (Phase 7
  // task 7). Sees every status, not just published + not-expired.
  //
  // Members' new and changed jobs are 'draft' until an admin approves them (approvals.ts). Old note:
  // No separate approve/reject moderation queue: checked the legacy Job.js
  // model directly — its `status` enum is exactly ['draft', 'published',
  // 'closed', 'expired'], matching what was already ported here, no
  // pending/rejected state. adminUpdate exposes `status` as a normal field
  // edit (Phase 7 task 6, BLOCKERS.md) — same call as businesses.
  adminList: adminProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        search: z.string().trim().max(100).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const where = input.search
        ? or(ilike(jobs.title, `%${input.search}%`), ilike(jobs.company, `%${input.search}%`))
        : undefined;

      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select()
          .from(jobs)
          .where(where)
          .orderBy(desc(jobs.createdAt))
          .limit(ADMIN_PAGE_SIZE)
          .offset((input.page - 1) * ADMIN_PAGE_SIZE),
        ctx.db.select({ total: count() }).from(jobs).where(where),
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

  adminUpdate: adminProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        title: z.string().max(1200).transform(stripTags).pipe(z.string().trim().min(2).max(200)).optional(),
        company: z.string().max(1200).transform(stripTags).pipe(z.string().trim().min(2).max(200)).optional(),
        area: z.string().trim().min(1).max(120).optional(),
        employmentType: z.enum(JOB_TYPE_VALUES).optional(),
        remoteType: z.enum(JOB_REMOTE_VALUES).optional(),
        industry: z.string().trim().max(80).nullable().optional(),
        experienceLevel: z.enum(JOB_EXPERIENCE_LEVEL_VALUES).optional(),
        skills: z.array(z.string().trim().min(1).max(40)).max(20).nullable().optional(),
        description: z.string().max(9000).transform(stripTags).pipe(z.string().trim().min(20).max(8000)).optional(),
        salaryMin: z.number().int().min(0).nullable().optional(),
        salaryMax: z.number().int().min(0).nullable().optional(),
        salaryCurrency: z.enum(['AED', 'USD', 'INR']).optional(),
        salaryPeriod: z.enum(jobSalaryPeriodEnum.enumValues).optional(),
        salaryVisible: z.boolean().optional(),
        applyMethod: z.enum(jobApplyMethodEnum.enumValues).optional(),
        applyEmail: z.string().trim().email().nullable().optional(),
        applyUrl: httpUrlSchema.nullable().optional(),
        status: z.enum(jobStatusEnum.enumValues).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...patch } = input;
      const [updated] = await ctx.db
        .update(jobs)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(jobs.id, id))
        .returning();

      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Job not found' });
      return updated;
    }),

  adminDelete: adminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [deleted] = await ctx.db
        .delete(jobs)
        .where(eq(jobs.id, input.id))
        .returning({ id: jobs.id });

      if (!deleted) throw new TRPCError({ code: 'NOT_FOUND', message: 'Job not found' });
      return deleted;
    }),

  // Profile Enhancement Phase 1.5 task 1's `jobs_applied` — this app has
  // no application-tracking system (see job-application-clicks.ts for
  // why); this logs "clicked Apply," not a confirmed application.
  // Public (not protectedProcedure) so an anonymous visitor's click
  // doesn't throw a console-visible UNAUTHORIZED error from the
  // fire-and-forget client call — it just silently no-ops, same as a
  // signed-in caller with no `members` row yet (nothing to attribute
  // the click to).
  trackApplyClick: publicProcedure
    .input(z.object({ jobId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.userId) return { tracked: false as const };
      const [memberRow] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1);
      if (!memberRow) return { tracked: false as const };

      await ctx.db.insert(jobApplicationClicks).values({ memberId: memberRow.id, jobId: input.jobId });
      // Engagement Phase 5, re-prompted — task's own "First job
      // application" trigger, substituted onto this app's own real
      // "clicked Apply" signal (see jobApplicationClicks' own schema
      // comment on why there's no confirmed-application concept here).
      await checkFirstJobApplicationAchievement(ctx.db, memberRow.id);
      return { tracked: true as const };
    }),

  /** The poster marks the position filled. The job leaves the public board. */
  close: protectedProcedure.input(z.object({ id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    const [row] = await ctx.db.update(jobs).set({ status: 'closed', updatedAt: new Date() }).where(and(eq(jobs.id, input.id), eq(jobs.posterId, ctx.userId), ne(jobs.status, 'closed'))).returning({ id: jobs.id });
    if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Job not found' });
    void deleteJobFromIndex(row.id);
    return row;
  }),

  /** What the signed-in member can do on one job: their profile for applying, and whether they applied. */
  myApplication: protectedProcedure.input(z.object({ jobId: z.string().uuid() })).query(async ({ ctx, input }) => {
    const [[profile], [applied]] = await Promise.all([
      ctx.db.select({ approvedAt: networkProfiles.approvedAt, status: networkProfiles.status }).from(networkProfiles).where(eq(networkProfiles.userId, ctx.userId)).limit(1),
      ctx.db.select({ id: jobApplications.id }).from(jobApplications).where(and(eq(jobApplications.jobId, input.jobId), eq(jobApplications.userId, ctx.userId))).limit(1),
    ]);
    const state = !profile ? ('none' as const) : profile.approvedAt && profile.status !== 'rejected' ? ('ready' as const) : ('waiting' as const);
    return { profile: state, applied: !!applied };
  }),

  sendApplication: protectedProcedure.input(z.object({ jobId: z.string().uuid(), agree: z.literal(true) })).mutation(async ({ ctx, input }) => {
    await limit(`apply:${ctx.userId}`, 20);
    const [job] = await ctx.db.select({ posterId: jobs.posterId, title: jobs.title }).from(jobs).where(and(eq(jobs.id, input.jobId), eq(jobs.status, 'published'), eq(jobs.applyMethod, 'internal'), notExpired!)).limit(1);
    if (!job || job.posterId === ctx.userId) throw new TRPCError({ code: 'NOT_FOUND', message: 'This job is not open for applications.' });
    const [profile] = await ctx.db.select({ id: networkProfiles.id }).from(networkProfiles).where(and(eq(networkProfiles.userId, ctx.userId), isNotNull(networkProfiles.approvedAt), ne(networkProfiles.status, 'rejected'))).limit(1);
    if (!profile) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Your network profile must be approved first.' });
    const [added] = await ctx.db.insert(jobApplications).values({ jobId: input.jobId, userId: ctx.userId }).onConflictDoNothing().returning({ id: jobApplications.id });
    if (added) {
      const [poster] = await ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, job.posterId)).limit(1);
      if (poster) await sendNotification(ctx.db, { memberId: poster.id, type: 'message', title: `New applicant: ${job.title}`.slice(0, 200), content: null, link: `/jobs/${input.jobId}/applicants` }).catch((err) => console.error('Applicant notice failed:', err instanceof Error ? err.message : 'unknown error'));
    }
    return { ok: true };
  }),

  withdraw: protectedProcedure.input(z.object({ jobId: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    await ctx.db.delete(jobApplications).where(and(eq(jobApplications.jobId, input.jobId), eq(jobApplications.userId, ctx.userId)));
    return { ok: true };
  }),

  report: protectedProcedure.input(z.object({ jobId: z.string().uuid(), reason: z.string().max(1200).transform(stripTags).pipe(z.string().trim().min(5).max(300)) })).mutation(async ({ ctx, input }) => {
    await limit(`report:${ctx.userId}`, 5);
    const [job] = await ctx.db.select({ id: jobs.id }).from(jobs).where(and(eq(jobs.id, input.jobId), eq(jobs.status, 'published'))).limit(1);
    if (!job) throw new TRPCError({ code: 'NOT_FOUND', message: 'Job not found' });
    await ctx.db.insert(jobReports).values({ jobId: job.id, reporterId: ctx.userId, reason: input.reason }).onConflictDoNothing();
    return { ok: true };
  }),

  setAlert: protectedProcedure
    .input(z.object({ industry: z.string().max(80), employmentType: z.enum(['', ...JOB_TYPE_VALUES]) }).nullable())
    .mutation(async ({ ctx, input }) => {
      if (!input) await ctx.db.delete(jobAlerts).where(eq(jobAlerts.userId, ctx.userId));
      else await ctx.db.insert(jobAlerts).values({ userId: ctx.userId, ...input }).onConflictDoUpdate({ target: jobAlerts.userId, set: input });
      return { ok: true };
    }),
});
