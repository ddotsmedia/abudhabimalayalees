import { createTRPCRouter, publicProcedure, protectedProcedure } from '../trpc';
import { z } from 'zod';
import { db } from '@/server/db';
import { businesses } from '@/server/db/schema/businesses';
import { desc, eq, like, sql } from 'drizzle-orm';

export const recommendationsRouter = createTRPCRouter({
  getRecommendations: protectedProcedure
    .input(
      z.object({
        userId: z.string(),
        limit: z.number().max(20).default(6),
        category: z.string().optional(),
      })
    )
    .query(async ({ input }) => {
      try {
        const similarBusinesses = await db.query.businesses.findMany({
          where: (businesses) => {
            if (input.category) {
              return like(businesses.category, `%${input.category}%`);
            }
            return undefined;
          },
          limit: input.limit,
          orderBy: (businesses) => [desc(businesses.reviewCount), desc(businesses.rating)],
          with: {
            reviews: {
              limit: 3,
            },
          },
        });

        return {
          success: true,
          recommendations: similarBusinesses,
        };
      } catch (error) {
        console.error('Error fetching recommendations:', error);
        throw error;
      }
    }),

  getTrendingBusinesses: publicProcedure
    .input(
      z.object({
        limit: z.number().max(20).default(6),
        timeWindow: z.enum(['day', 'week', 'month']).default('week'),
      })
    )
    .query(async ({ input }) => {
      try {
        const businesses_list = await db.query.businesses.findMany({
          orderBy: (businesses) => [desc(businesses.viewCount), desc(businesses.reviewCount)],
          limit: input.limit,
          with: {
            reviews: {
              limit: 2,
            },
          },
        });

        return {
          success: true,
          businesses: businesses_list,
        };
      } catch (error) {
        console.error('Error fetching trending businesses:', error);
        throw error;
      }
    }),

  getSimilarBusinesses: publicProcedure
    .input(
      z.object({
        businessId: z.string().uuid(),
        limit: z.number().max(10).default(6),
      })
    )
    .query(async ({ input }) => {
      try {
        const refBusiness = await db.query.businesses.findFirst({
          where: (businesses) => eq(businesses.id, input.businessId),
        });

        if (!refBusiness) {
          return {
            success: false,
            businesses: [],
            message: 'Business not found',
          };
        }

        const similarBusinesses = await db.query.businesses.findMany({
          where: (businesses) => {
            return sql`
              ${businesses.category} ILIKE ${'%' + refBusiness.category + '%'} 
              AND ${businesses.id} != ${input.businessId}
              AND ${businesses.rating} >= 3.5
            `;
          },
          limit: input.limit,
          orderBy: (businesses) => [desc(businesses.rating)],
          with: {
            reviews: {
              limit: 2,
            },
          },
        });

        return {
          success: true,
          businesses: similarBusinesses,
        };
      } catch (error) {
        console.error('Error fetching similar businesses:', error);
        throw error;
      }
    }),

  recordUserInterest: protectedProcedure
    .input(
      z.object({
        businessId: z.string().uuid(),
        category: z.string(),
        interactionType: z.enum(['view', 'wishlist', 'inquiry', 'call']),
      })
    )
    .mutation(async ({ input, ctx }) => {
      try {
        console.log('Recording user interest:', {
          userId: ctx.session?.user?.id,
          ...input,
        });

        return {
          success: true,
          message: 'Interest recorded',
        };
      } catch (error) {
        console.error('Error recording user interest:', error);
        throw error;
      }
    }),
});
