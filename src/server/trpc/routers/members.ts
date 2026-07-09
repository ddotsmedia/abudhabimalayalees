import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, asc, count, desc, eq, ilike, or } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure } from '@/server/trpc/trpc';
import { members } from '@/server/db/schema';
import { UAE_AREA_VALUES } from '@/server/db/schema/enums';

const PAGE_SIZE = 12;

// Contact fields are only included for signed-in users (Phase 3 task 5).
// The list/card view never needed them in the first place — matches the
// legacy directory.html, whose cards never rendered phone/email either.
// `contactInfoVisible` is returned explicitly rather than letting the page
// infer auth state from whether phone/email happen to be truthy — a member
// with no phone on file and a signed-in viewer must not look identical to
// an anonymous viewer who's simply not allowed to see it.
function toDetail(row: typeof members.$inferSelect, isAuthed: boolean) {
  if (isAuthed) return { ...row, contactInfoVisible: true as const };
  return { ...row, phone: null, email: null, whatsapp: null, contactInfoVisible: false as const };
}

export const membersRouter = createTRPCRouter({
  list: publicProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        search: z.string().trim().max(100).optional(),
        area: z.enum(UAE_AREA_VALUES).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const conditions = [eq(members.showOnDirectory, true), eq(members.isPubliclyVisible, true)];
      if (input.area) conditions.push(eq(members.uaeArea, input.area));
      if (input.search) {
        const term = `%${input.search}%`;
        conditions.push(or(ilike(members.name, term), ilike(members.occupation, term))!);
      }
      const where = and(...conditions);

      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select({
            id: members.id,
            name: members.name,
            photo: members.photo,
            uaeArea: members.uaeArea,
            occupation: members.occupation,
            isFeatured: members.isFeatured,
          })
          .from(members)
          .where(where)
          .orderBy(desc(members.isFeatured), asc(members.name))
          .limit(PAGE_SIZE)
          .offset((input.page - 1) * PAGE_SIZE),
        ctx.db.select({ total: count() }).from(members).where(where),
      ]);

      const total = totalRows[0]?.total ?? 0;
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
        .from(members)
        .where(
          and(
            eq(members.id, input.id),
            eq(members.showOnDirectory, true),
            eq(members.isPubliclyVisible, true)
          )
        )
        .limit(1);

      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Member not found' });

      return toDetail(row, !!ctx.session?.user);
    }),
});
