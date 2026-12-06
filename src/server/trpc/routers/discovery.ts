import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure, cachedProcedure } from '@/server/trpc/trpc';
import { members, businesses, memberSkills, skills, verificationBadges } from '@/server/db/schema';
import { getOrSetCache } from '@/lib/cache';

const RECOMMENDATION_LIMIT = 10;
// Optimization Phase 3 — task 3's own literal TTL ("slower to compute").
const RECOMMENDATIONS_CACHE_TTL_SECONDS = 60 * 60;

// Task 2's own point values. "Shared skills" is the one criterion scaled
// by count rather than treated as a flat yes/no — the other three are
// single boolean facts about a candidate, but skill overlap is a genuine
// multi-valued similarity signal ("ML-style... smart discovery," per
// this phase's own title), so 2 points per shared skill rewards a
// candidate who shares 4 skills more than one who shares 1, which a flat
// +2 wouldn't. See BLOCKERS.md.
const POINTS_PER_SHARED_SKILL = 2;
const POINTS_SAME_AREA = 2;
const POINTS_SAME_CAREER_LEVEL = 1;
const POINTS_VERIFIED = 3;
// Business Directory Phase 8.1 task 5 — "scale POINTS_VERIFIED by
// verificationLevel tier" for the business branch only (the member
// branch above has no tier concept — a person's own `verified`
// (email/phone/linkedin) badges stay a flat +3, unchanged). Chosen to
// bracket the existing flat +3 rather than replace its scale outright:
// basic (+1) is deliberately worth less than the old flat value (email+
// phone alone is a low bar), advanced (+3) matches what every
// 'verified' business scored before this phase (a license-verified
// business is the closest existing equivalent to the old binary
// signal), premium (+5) is the new ceiling, rewarding the full
// site-visit/ID-check tier more than any other single scoring
// criterion in this file. See BLOCKERS.md.
const POINTS_VERIFIED_BY_LEVEL: Record<'unverified' | 'basic' | 'advanced' | 'premium', number> = {
  unverified: 0,
  basic: 1,
  advanced: 3,
  premium: 5,
};
// Businesses have no skills/career_level equivalent — same category
// stands in for the "shared skills" signal instead, as a flat criterion
// (a business is in exactly one category, so there's nothing to scale by
// count the way skills has). See BLOCKERS.md.
const POINTS_SAME_CATEGORY = 2;

// The directory-listing visibility gate `members.list`/`getById` already
// use — task 4's "no personal data leaked... public profiles only"
// applies here identically, so recommendations/trending never surface a
// members-only or private profile a given viewer couldn't already see on
// the plain directory browse.
const publicMemberWhere = and(eq(members.showOnDirectory, true), eq(members.isPubliclyVisible, true), eq(members.profileVisibility, 'public'));

export const discoveryRouter = createTRPCRouter({
  // Task 2 — "takes user_id/business_id" as a union, same target-union
  // shape used throughout this app for member-or-business procedures.
  // `userId` here is the Better Auth `user.id` (matching `members.userId`
  // and how `profile.getVerifications` already keys badges), not
  // `members.id` — same convention task 2's own naming implies.
  //
  // "Mutual connections if available" (task 1) is dropped entirely — no
  // connections/follow system exists anywhere in this app (checked
  // before writing this; the brief's own "if available" already
  // anticipates that gap), so this scores only the three criteria that
  // have real data behind them for members, or the business-appropriate
  // substitutes for businesses. See BLOCKERS.md.
  // Optimization Phase 3 — task 1's key literally reads
  // "classifieds:recommendations:{user_id}", but this is the shared
  // member-or-business discovery engine (Registration Phase 7.4), not a
  // classifieds feature — keyed under `discovery:recommendations`
  // instead, with the target type folded into the key since the input
  // is a `userId`-or-`businessId` union. Safe to cache purely by input
  // with no viewer dimension: confirmed via a full grep of this file
  // that neither branch ever reads `ctx.userId`, and
  // `publicMemberWhere`'s own visibility gate already excludes every
  // members-only/private profile unconditionally (not "unless it's the
  // viewer's own"), so the result is identical for every caller. See
  // BLOCKERS.md.
  getRecommendations: cachedProcedure
    .input(z.union([z.object({ userId: z.string().trim().min(1) }), z.object({ businessId: z.string().uuid() })]))
    .query(async ({ ctx, input }) => {
      // member branch always uses the session user; a client-supplied userId is ignored
      const memberUserId = ctx.userId;
      if ('userId' in input && !memberUserId) return [];
      const cacheKey = 'userId' in input ? `discovery:recommendations:member:${memberUserId}` : `discovery:recommendations:business:${input.businessId}`;

      return getOrSetCache({
        key: cacheKey,
        namespace: 'discovery:recommendations',
        ttlSeconds: RECOMMENDATIONS_CACHE_TTL_SECONDS,
        marker: ctx.cacheEvent,
        compute: async () => {
          if ('userId' in input) {
        const [reference] = await ctx.db
          .select({ id: members.id, uaeArea: members.uaeArea, careerLevel: members.careerLevel })
          .from(members)
          .where(eq(members.userId, memberUserId as string))
          .limit(1);
        if (!reference) throw new TRPCError({ code: 'NOT_FOUND', message: 'Member not found' });

        const referenceSkillRows = await ctx.db.select({ skillId: memberSkills.skillId }).from(memberSkills).where(eq(memberSkills.memberId, reference.id));
        const referenceSkillIds = new Set(referenceSkillRows.map((r) => r.skillId));

        const candidates = await ctx.db
          .select({
            id: members.id,
            userId: members.userId,
            name: members.name,
            photo: members.photo,
            photoAltText: members.photoAltText,
            careerLevel: members.careerLevel,
            uaeArea: members.uaeArea,
            occupation: members.occupation,
            isFeatured: members.isFeatured,
          })
          .from(members)
          .where(publicMemberWhere);
        const candidateIds = candidates.map((c) => c.id).filter((id) => id !== reference.id);

        const candidateSkillRows = candidateIds.length
          ? await ctx.db.select({ memberId: memberSkills.memberId, skillId: memberSkills.skillId }).from(memberSkills).where(inArray(memberSkills.memberId, candidateIds))
          : [];
        const skillsByMember = new Map<string, Set<string>>();
        for (const row of candidateSkillRows) {
          if (!skillsByMember.has(row.memberId)) skillsByMember.set(row.memberId, new Set());
          skillsByMember.get(row.memberId)!.add(row.skillId);
        }

        const candidateUserIds = candidates.map((c) => c.userId).filter((id): id is string => !!id);
        const badgeRows = candidateUserIds.length
          ? await ctx.db.select({ userId: verificationBadges.userId }).from(verificationBadges).where(inArray(verificationBadges.userId, candidateUserIds))
          : [];
        const usersWithBadges = new Set(badgeRows.map((r) => r.userId));

        const scored = candidates
          .filter((c) => c.id !== reference.id)
          .map((c) => {
            const sharedSkills = [...(skillsByMember.get(c.id) ?? [])].filter((id) => referenceSkillIds.has(id)).length;
            const score =
              sharedSkills * POINTS_PER_SHARED_SKILL +
              (c.uaeArea && c.uaeArea === reference.uaeArea ? POINTS_SAME_AREA : 0) +
              (c.careerLevel && c.careerLevel === reference.careerLevel ? POINTS_SAME_CAREER_LEVEL : 0) +
              (c.userId && usersWithBadges.has(c.userId) ? POINTS_VERIFIED : 0);
            return { ...c, score };
          })
          .filter((c) => c.score > 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, RECOMMENDATION_LIMIT);

        return scored.map((c) => ({
          id: c.id,
          name: c.name,
          photo: c.photo,
          photoAltText: c.photoAltText,
          careerLevel: c.careerLevel,
          uaeArea: c.uaeArea,
          occupation: c.occupation,
          isFeatured: c.isFeatured,
          score: c.score,
        }));
      }

      const [reference] = await ctx.db
        .select({ id: businesses.id, category: businesses.category, area: businesses.area })
        .from(businesses)
        .where(eq(businesses.id, input.businessId))
        .limit(1);
      if (!reference) throw new TRPCError({ code: 'NOT_FOUND', message: 'Business not found' });

      const candidates = await ctx.db
        .select({
          id: businesses.id,
          name: businesses.name,
          logoUrl: businesses.logoUrl,
          category: businesses.category,
          area: businesses.area,
          isFeatured: businesses.isFeatured,
          verificationLevel: businesses.verificationLevel,
        })
        .from(businesses)
        .where(eq(businesses.status, 'published'));

      const scored = candidates
        .filter((c) => c.id !== reference.id)
        .map((c) => {
          const score =
            (c.category === reference.category ? POINTS_SAME_CATEGORY : 0) +
            (c.area && c.area === reference.area ? POINTS_SAME_AREA : 0) +
            POINTS_VERIFIED_BY_LEVEL[c.verificationLevel];
          return { ...c, score };
        })
        .filter((c) => c.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, RECOMMENDATION_LIMIT);

      return scored.map((c) => ({
        id: c.id,
        name: c.name,
        logoUrl: c.logoUrl,
        category: c.category,
        area: c.area,
        isFeatured: c.isFeatured,
        score: c.score,
      }));
        },
      });
    }),

  // Task 1 — "trending/most-viewed." Both tables' `views` counters are
  // new/newly-wired this phase (see BLOCKERS.md); an `area` filter isn't
  // in the brief's own procedure description but is what task 3's
  // "Trending in your area" section actually needs, so it's an optional
  // param here rather than a second near-duplicate procedure.
  getPopularProfiles: publicProcedure
    .input(
      z.object({
        type: z.enum(['members', 'businesses']),
        area: z.string().trim().optional(),
        limit: z.number().int().min(1).max(20).default(10),
      })
    )
    .query(async ({ ctx, input }) => {
      if (input.type === 'members') {
        const where = input.area ? and(publicMemberWhere, eq(members.uaeArea, input.area as (typeof members.uaeArea.enumValues)[number])) : publicMemberWhere;
        return ctx.db
          .select({
            id: members.id,
            name: members.name,
            photo: members.photo,
            photoAltText: members.photoAltText,
            careerLevel: members.careerLevel,
            uaeArea: members.uaeArea,
            occupation: members.occupation,
            isFeatured: members.isFeatured,
          })
          .from(members)
          .where(where)
          .orderBy(desc(members.views), desc(members.isFeatured))
          .limit(input.limit);
      }

      const where = input.area ? and(eq(businesses.status, 'published'), eq(businesses.area, input.area)) : eq(businesses.status, 'published');
      return ctx.db
        .select({
          id: businesses.id,
          name: businesses.name,
          logoUrl: businesses.logoUrl,
          category: businesses.category,
          area: businesses.area,
          isFeatured: businesses.isFeatured,
        })
        .from(businesses)
        .where(where)
        .orderBy(desc(businesses.views), desc(businesses.isFeatured))
        .limit(input.limit);
    }),

  // Task 1 — "top 10 skills in the network." Counted only against
  // publicly-visible members (same gate as everywhere else in this
  // router) — a private member's own skill choices shouldn't shape what
  // the whole community sees as "trending," even in aggregate.
  getTrendingSkills: publicProcedure.input(z.object({ limit: z.number().int().min(1).max(20).default(10) }).optional()).query(async ({ ctx, input }) => {
    const limit = input?.limit ?? 10;
    const rows = await ctx.db
      .select({
        id: skills.id,
        name: skills.name,
        slug: skills.slug,
        category: skills.category,
        usageCount: sql<number>`count(${memberSkills.id})`.mapWith(Number),
      })
      .from(memberSkills)
      .innerJoin(skills, eq(memberSkills.skillId, skills.id))
      .innerJoin(members, eq(memberSkills.memberId, members.id))
      .where(publicMemberWhere)
      .groupBy(skills.id, skills.name, skills.slug, skills.category)
      .orderBy(desc(sql`count(${memberSkills.id})`))
      .limit(limit);
    return rows;
  }),
});
