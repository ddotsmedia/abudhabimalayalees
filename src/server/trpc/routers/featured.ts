import { z } from 'zod';
import { and, asc, eq, gte, lte } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure } from '@/server/trpc/trpc';
import { businesses, featuredBusinesses, productCategories } from '@/server/db/schema';

// Business Directory Phase 12.1 -- the public-read half of the new
// "featured campaign" system (admin CRUD lives in `admin.ts`, same
// admin-mutations-vs-public-reads split this app already uses
// elsewhere, e.g. review moderation). A genuinely new dedicated
// router, same "no existing namespace fits" precedent as `search`/
// `pages`/`inquiries`.
const HOMEPAGE_LIMIT = 5;
const CATEGORY_LIMIT = 5;

// Shared by both procedures below -- "currently running" means
// `isActive` AND today falls inside [startDate, endDate], not just one
// or the other (an admin pausing a campaign mid-flight, or a campaign
// whose date range simply hasn't started/has already ended, must both
// stop it from showing).
function currentlyActive() {
  const now = new Date();
  return and(eq(featuredBusinesses.isActive, true), lte(featuredBusinesses.startDate, now), gte(featuredBusinesses.endDate, now));
}

export const featuredRouter = createTRPCRouter({
  // Task 3's "/business-directory shows 'Featured Suppliers' section
  // (top carousel, 3-5 businesses)."
  getFeaturedForHomepage: publicProcedure.query(async ({ ctx }) => {
    return ctx.db
      .select({
        id: businesses.id,
        name: businesses.name,
        logoUrl: businesses.logoUrl,
        category: businesses.category,
        area: businesses.area,
        isFeatured: businesses.isFeatured,
        reviewBadges: businesses.reviewBadges,
        verificationLevel: businesses.verificationLevel,
        supplierTypes: businesses.supplierTypes,
        foundedYear: businesses.foundedYear,
        employeeCount: businesses.employeeCount,
      })
      .from(featuredBusinesses)
      .innerJoin(businesses, eq(businesses.id, featuredBusinesses.businessId))
      .where(and(eq(featuredBusinesses.featuredType, 'directory_homepage'), eq(businesses.status, 'published'), currentlyActive()))
      .orderBy(asc(featuredBusinesses.createdAt))
      .limit(HOMEPAGE_LIMIT);
  }),

  // Task 3's "each category page shows 'Featured in [Category]' banner
  // with businesses." Takes a slug (the public identifier
  // `/categories/[slug]` itself already uses, same "slug is the public
  // id, not a raw uuid" posture Business Directory Phase 10.3's
  // `search.advancedSearch` established) rather than a raw
  // `categoryId`.
  getFeaturedForCategory: publicProcedure.input(z.object({ categorySlug: z.string().trim().min(1).max(160) })).query(async ({ ctx, input }) => {
    const [category] = await ctx.db.select({ id: productCategories.id }).from(productCategories).where(eq(productCategories.slug, input.categorySlug)).limit(1);
    if (!category) return [];

    return ctx.db
      .select({
        id: businesses.id,
        name: businesses.name,
        logoUrl: businesses.logoUrl,
        category: businesses.category,
        area: businesses.area,
        isFeatured: businesses.isFeatured,
        reviewBadges: businesses.reviewBadges,
        verificationLevel: businesses.verificationLevel,
        supplierTypes: businesses.supplierTypes,
        foundedYear: businesses.foundedYear,
        employeeCount: businesses.employeeCount,
      })
      .from(featuredBusinesses)
      .innerJoin(businesses, eq(businesses.id, featuredBusinesses.businessId))
      .where(
        and(
          eq(featuredBusinesses.featuredType, 'category_page'),
          eq(featuredBusinesses.categoryId, category.id),
          eq(businesses.status, 'published'),
          currentlyActive()
        )
      )
      .orderBy(asc(featuredBusinesses.createdAt))
      .limit(CATEGORY_LIMIT);
  }),
});
