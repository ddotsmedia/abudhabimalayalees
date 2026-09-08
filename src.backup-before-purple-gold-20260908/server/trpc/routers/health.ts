import { sql } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure } from '@/server/trpc/trpc';

export const healthRouter = createTRPCRouter({
  check: publicProcedure.query(async ({ ctx }) => {
    const result = await ctx.db.execute(sql`select 1 as ok`);
    return {
      status: 'ok' as const,
      dbConnected: result.length > 0,
      timestamp: new Date().toISOString(),
    };
  }),
});
