import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { count, eq, desc, inArray, sql } from 'drizzle-orm';
import { createTRPCRouter, adminProcedure } from '@/server/trpc/trpc';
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
} from '@/server/db/schema';
import { COMPLIANCE_CHECK_TYPE_VALUES } from '@/server/db/schema/enums';
import { setBusinessBadge } from '@/lib/badges';
import { sendEmail } from '@/lib/email';

const ADMIN_PAGE_SIZE = 30;
// Registration Phase 4.3 — task 1's own `next_check_at` field implies a
// periodic re-audit cadence; the brief doesn't say how often, so 90 days
// (a quarterly cadence) is a judgment call, not a literal spec value.
const COMPLIANCE_RECHECK_DAYS = 90;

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
    ] = await Promise.all([
      ctx.db.select({ total: count() }).from(members),
      ctx.db.select({ total: count() }).from(businesses),
      ctx.db.select({ total: count() }).from(jobs),
      ctx.db.select({ total: count() }).from(galleryImages),
      ctx.db.select({ total: count() }).from(events),
      ctx.db.select({ total: count() }).from(llhRegistrations),
      ctx.db.select({ total: count() }).from(classifieds),
      ctx.db.select({ total: count() }).from(posts),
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
});
