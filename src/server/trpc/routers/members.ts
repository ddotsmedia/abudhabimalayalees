import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, asc, count, desc, eq, ilike, or } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure, protectedProcedure, adminProcedure } from '@/server/trpc/trpc';
import { members } from '@/server/db/schema';
import { UAE_AREA_VALUES, membershipTypeEnum, membershipStatusEnum } from '@/server/db/schema/enums';
import { uploadBuffer, deleteStoredFile } from '@/lib/storage';

const PAGE_SIZE = 12;
const ADMIN_PAGE_SIZE = 30;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
};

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

  // Backs /profile (Phase: Profile edit page) — a signed-in user with no
  // member record yet (registered but never appeared in the directory)
  // gets `null` here, not a 404; the form treats that as "create on
  // save" rather than an error. Scoped by ctx.userId alone, no id input,
  // so there's no id-guessing surface at all for this one.
  getOwnProfile: protectedProcedure.query(async ({ ctx }) => {
    const [row] = await ctx.db.select().from(members).where(eq(members.userId, ctx.userId)).limit(1);
    return row ?? null;
  }),

  // Create-on-save via a single atomic upsert targeting the `userId`
  // unique constraint — not a SELECT-then-branch-to-insert-or-update,
  // which would leave a TOCTOU race between the check and the write (two
  // rapid double-clicks on Save could otherwise both see "no row yet"
  // and both try to insert, hitting the unique constraint anyway). No id
  // input on this mutation at all: the write always targets "the row
  // whose userId is mine," so there is structurally no way for one
  // account to reach another account's row through this endpoint,
  // regardless of what's in the request body — a stronger guarantee
  // than the Dashboard's id-plus-ownership-check pattern (BLOCKERS.md
  // #91), not just the same rigor.
  updateOwnProfile: protectedProcedure
    .input(
      z.object({
        name: z.string().trim().min(1).max(255),
        email: z.string().trim().email().max(255).optional(),
        phone: z.string().trim().max(30).optional(),
        whatsapp: z.string().trim().max(30).optional(),
        occupation: z.string().trim().max(500).optional(),
        company: z.string().trim().max(500).optional(),
        uaeArea: z.enum(UAE_AREA_VALUES).optional(),
        keralaDistrict: z.string().trim().max(50).optional(),
        joinedYear: z
          .number()
          .int()
          .min(1900)
          .max(new Date().getFullYear())
          .optional(),
        bio: z.string().trim().max(4000).optional(),
        showOnDirectory: z.boolean().default(true),
        photo: z
          .object({
            filename: z.string().trim().min(1).max(255),
            contentType: z.enum(['image/jpeg', 'image/png', 'image/gif', 'image/webp']),
            dataBase64: z.string().min(1),
          })
          .optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Only needed to know what to clean up if the photo is being
      // replaced — the upsert itself doesn't depend on this read, so a
      // race here just means an old file is occasionally left orphaned
      // rather than a correctness problem.
      const [existing] = await ctx.db.select({ photo: members.photo }).from(members).where(eq(members.userId, ctx.userId)).limit(1);

      let photoUrl: string | undefined;
      if (input.photo) {
        const buffer = Buffer.from(input.photo.dataBase64, 'base64');
        if (buffer.length === 0) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Photo is empty' });
        if (buffer.length > MAX_UPLOAD_BYTES) {
          throw new TRPCError({ code: 'PAYLOAD_TOO_LARGE', message: 'Photo must be 5MB or smaller' });
        }
        const ext = MIME_TO_EXT[input.photo.contentType];
        const key = `members/${randomUUID()}.${ext}`;
        photoUrl = await uploadBuffer(buffer, key, input.photo.contentType);
      }

      const patch = {
        name: input.name,
        email: input.email ?? null,
        phone: input.phone ?? null,
        whatsapp: input.whatsapp ?? null,
        occupation: input.occupation ?? null,
        company: input.company ?? null,
        uaeArea: input.uaeArea ?? null,
        keralaDistrict: input.keralaDistrict ?? null,
        joinedYear: input.joinedYear ?? null,
        bio: input.bio ?? null,
        // Single combined toggle in the UI — showOnDirectory and
        // isPubliclyVisible both gate the same public-list/getById
        // query identically today (see `list`'s `where`), so exposing
        // them as two separate checkboxes would just be confusing
        // without any real behavioral difference. See BLOCKERS.md.
        showOnDirectory: input.showOnDirectory,
        isPubliclyVisible: input.showOnDirectory,
      };

      const [result] = await ctx.db
        .insert(members)
        .values({ userId: ctx.userId, ...patch, photo: photoUrl ?? null })
        .onConflictDoUpdate({
          target: members.userId,
          set: { ...patch, updatedAt: new Date(), ...(photoUrl ? { photo: photoUrl } : {}) },
        })
        .returning();

      if (photoUrl && existing?.photo) {
        await deleteStoredFile(existing.photo);
      }

      return result;
    }),

  // Admin-only — role==='admin' enforced by adminProcedure itself (Phase 7
  // task 7). Unlike the public list, sees every member regardless of
  // showOnDirectory/isPubliclyVisible, and returns full rows (no
  // contact-hiding — an admin is always "authed" for this purpose).
  adminList: adminProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        search: z.string().trim().max(100).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const where = input.search
        ? or(ilike(members.name, `%${input.search}%`), ilike(members.email, `%${input.search}%`))
        : undefined;

      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select()
          .from(members)
          .where(where)
          .orderBy(desc(members.createdAt))
          .limit(ADMIN_PAGE_SIZE)
          .offset((input.page - 1) * ADMIN_PAGE_SIZE),
        ctx.db.select({ total: count() }).from(members).where(where),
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

  // No adminCreate — members self-register via Phase 2 auth (Phase 7 task 4).
  adminUpdate: adminProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        name: z.string().trim().min(1).max(255).optional(),
        photo: z.string().trim().max(2000).nullable().optional(),
        email: z.string().trim().email().nullable().optional(),
        phone: z.string().trim().max(30).nullable().optional(),
        whatsapp: z.string().trim().max(30).nullable().optional(),
        occupation: z.string().trim().max(500).nullable().optional(),
        company: z.string().trim().max(500).nullable().optional(),
        uaeArea: z.enum(UAE_AREA_VALUES).nullable().optional(),
        keralaDistrict: z.string().trim().max(50).nullable().optional(),
        membershipType: z.enum(membershipTypeEnum.enumValues).optional(),
        membershipStatus: z.enum(membershipStatusEnum.enumValues).optional(),
        bio: z.string().trim().max(4000).nullable().optional(),
        isPubliclyVisible: z.boolean().optional(),
        showOnDirectory: z.boolean().optional(),
        isFeatured: z.boolean().optional(),
        isVerified: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...patch } = input;
      const [updated] = await ctx.db
        .update(members)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(members.id, id))
        .returning();

      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Member not found' });
      return updated;
    }),

  adminDelete: adminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [deleted] = await ctx.db
        .delete(members)
        .where(eq(members.id, input.id))
        .returning({ id: members.id });

      if (!deleted) throw new TRPCError({ code: 'NOT_FOUND', message: 'Member not found' });
      return deleted;
    }),
});
