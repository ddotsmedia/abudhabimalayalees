import { z } from 'zod';
import { and, asc, eq, isNull } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure } from '@/server/trpc/trpc';
import { professions } from '@/server/db/schema';
import { PROFESSION_CATEGORY_VALUES } from '@/server/db/schema/enums';

// Dynamic Profession/Role Management — the public, unauthenticated read
// side of the admin-managed `professions` catalog (see admin.ts's own
// getProfessions/createProfession/etc for the CRUD side). A genuinely
// new, dedicated router rather than folding this into `members`/`admin`
// — same "own namespace for a standalone reference-data concept"
// precedent as `categoriesRouter`. Only ever returns `is_active: true`,
// non-soft-deleted rows: this is the registration-time picker's own
// live data source (role-selection-step.tsx), which must never surface
// a profession an admin has paused or removed.
export const professionsRouter = createTRPCRouter({
  getActive: publicProcedure
    .input(z.object({ category: z.enum(PROFESSION_CATEGORY_VALUES).optional() }).optional())
    .query(async ({ ctx, input }) => {
      const conditions = [eq(professions.isActive, true), isNull(professions.deletedAt)];
      if (input?.category) conditions.push(eq(professions.category, input.category));

      const rows = await ctx.db
        .select({
          id: professions.id,
          name: professions.name,
          description: professions.description,
          icon: professions.icon,
          category: professions.category,
        })
        .from(professions)
        .where(and(...conditions))
        .orderBy(asc(professions.category), asc(professions.name));

      return { professions: rows };
    }),
});
