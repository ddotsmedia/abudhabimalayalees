import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { eq, and } from 'drizzle-orm';
import { adminProcedure, createTRPCRouter, protectedProcedure } from '@/server/trpc/trpc';
import { submitToIndexNow } from '@/lib/indexnow';
import { getSitemapBusinesses, getSitemapInfo, getSitemapNews, getSitemapQuestions, SITEMAP_PAGES } from '@/lib/sitemap';
import { db } from '@/server/db';
import { businesses, businessCitations } from '@/server/db/schema';
import { CITATION_STATUS_VALUES } from '@/server/db/schema/business-citations';
import { CITATION_DIRECTORIES, buildCitationRows, type CitationBusinessInput } from '@/lib/citation-tracker';

// SEO Phase 7.7 — genuinely new router (checked root.ts before adding
// this; no existing router owns anything SEO/citation-scoped as its own
// top-level namespace — `admin.getNapAudit`/`getHeadingAudit`/etc. are
// admin-only audits, not owner-facing). Citation status is real,
// per-business, owner-editable data — belongs in its own router the
// same way `vault`/`booking`/`comparison` each got their own small
// dedicated router rather than being folded into `businesses.ts`
// (already 3800+ lines).
//
// Owner-or-admin scoped (not adminProcedure-only, not public) — a
// citation checklist is exactly the kind of thing a business owner
// needs to see/edit about their OWN business, the same authorization
// shape `businesses.checkNAPConsistency` uses.
async function assertOwnerOrAdmin(ctx: { userId: string | null; session: { user: { role?: string | null } } | null }, businessId: string) {
  const [row] = await db
    .select({ id: businesses.id, ownerId: businesses.ownerId, name: businesses.name, address: businesses.address, area: businesses.area, emirate: businesses.emirate, gmbUrl: businesses.gmbUrl })
    .from(businesses)
    .where(eq(businesses.id, businessId))
    .limit(1);
  if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });
  const isOwner = !!ctx.userId && ctx.userId === row.ownerId;
  const isAdmin = ctx.session?.user?.role === 'admin';
  if (!isOwner && !isAdmin) throw new TRPCError({ code: 'FORBIDDEN' });
  return row;
}

export const seoRouter = createTRPCRouter({
  tellSearchEngines: adminProcedure.mutation(async () => {
    const [shops, guides, news, questions] = await Promise.all([getSitemapBusinesses(), getSitemapInfo(), getSitemapNews(), getSitemapQuestions()]);
    return submitToIndexNow([
      '/',
      ...SITEMAP_PAGES,
      ...shops.map((b) => `/business-directory/${b.id}`),
      ...guides.map((g) => `/info/${g.category}/${g.slug}`),
      ...news.map((n) => `/news/${n.slug}`),
      ...questions.map((q) => `/ask/${q.slug}`),
    ]);
  }),

  // SEO Phase 7.7 — "seo.getCitationStatus." Merges the static
  // directory catalog (src/lib/citation-tracker.ts) with whatever real
  // status rows exist for this business in `business_citations`. No
  // scraping/verification happens here or anywhere in this app — every
  // status is exactly what an owner/admin last reported, disclosed in
  // the admin/owner UI copy, not silently implied to be machine-checked.
  getCitationStatus: protectedProcedure
    .input(z.object({ businessId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const business = await assertOwnerOrAdmin(ctx, input.businessId);
      const persisted = await db
        .select({
          directoryKey: businessCitations.directoryKey,
          status: businessCitations.status,
          listingUrl: businessCitations.listingUrl,
          submittedAt: businessCitations.submittedAt,
          lastVerifiedAt: businessCitations.lastVerifiedAt,
          notes: businessCitations.notes,
        })
        .from(businessCitations)
        .where(eq(businessCitations.businessId, input.businessId));

      const input_: CitationBusinessInput = { name: business.name, address: business.address, area: business.area, emirate: business.emirate, gmbUrl: business.gmbUrl };
      const rows = buildCitationRows(input_, persisted);
      return {
        businessId: input.businessId,
        directories: rows,
        totalDirectories: CITATION_DIRECTORIES.length,
        completedCount: rows.filter((r) => r.status === 'listed' || r.status === 'verified').length,
      };
    }),

  // Owner/admin upsert — one row per (business, directory), same
  // "create lazily, only for what's actually been touched" posture
  // `business_citations`'s own schema comment documents. Plain status
  // toggle + optional real listing URL/notes the owner pastes in
  // themselves — never auto-verified (see this router's own header
  // comment on why this app can't scrape third-party sites).
  updateCitationStatus: protectedProcedure
    .input(
      z.object({
        businessId: z.string().uuid(),
        directoryKey: z.string().trim().min(1).max(60),
        status: z.enum(CITATION_STATUS_VALUES),
        listingUrl: z.string().trim().url().max(500).optional().or(z.literal('')),
        notes: z.string().trim().max(1000).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await assertOwnerOrAdmin(ctx, input.businessId);
      if (!CITATION_DIRECTORIES.some((d) => d.key === input.directoryKey)) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Unknown directory' });
      }
      const now = new Date();
      const listingUrl = input.listingUrl?.trim() ? input.listingUrl.trim() : null;

      const [existing] = await db
        .select({ id: businessCitations.id, submittedAt: businessCitations.submittedAt })
        .from(businessCitations)
        .where(and(eq(businessCitations.businessId, input.businessId), eq(businessCitations.directoryKey, input.directoryKey)))
        .limit(1);

      // `submittedAt` is set the first time status moves off
      // 'not_submitted', and never overwritten afterward (a real "when
      // did the owner first submit this" record, not a
      // last-touched timestamp — `updatedAt` already covers that).
      const submittedAt = existing?.submittedAt ?? (input.status !== 'not_submitted' ? now : null);
      const lastVerifiedAt = input.status === 'verified' ? now : undefined;

      if (existing) {
        const [updated] = await db
          .update(businessCitations)
          .set({
            status: input.status,
            listingUrl,
            notes: input.notes ?? null,
            submittedAt,
            ...(lastVerifiedAt ? { lastVerifiedAt } : {}),
            updatedAt: now,
          })
          .where(eq(businessCitations.id, existing.id))
          .returning();
        return updated;
      }

      const [created] = await db
        .insert(businessCitations)
        .values({
          businessId: input.businessId,
          directoryKey: input.directoryKey,
          status: input.status,
          listingUrl,
          notes: input.notes ?? null,
          submittedAt,
          lastVerifiedAt: input.status === 'verified' ? now : null,
        })
        .returning();
      return created;
    }),
});
