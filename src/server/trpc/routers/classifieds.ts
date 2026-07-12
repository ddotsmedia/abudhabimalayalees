import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, count, desc, eq, gte, ilike, or } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure, protectedProcedure, adminProcedure } from '@/server/trpc/trpc';
import { classifieds, members } from '@/server/db/schema';
import { CLASSIFIED_CATEGORY_VALUES, classifiedStatusEnum, UAE_AREA_VALUES } from '@/server/db/schema/enums';
import { uploadBuffer, deleteStoredFile } from '@/lib/storage';
import { checkRateLimit, formatRetryAfter } from '@/lib/rate-limit';

const PAGE_SIZE = 12;
const ADMIN_PAGE_SIZE = 30;

// Nginx's client_max_body_size is 16M (see SECURITY_AUDIT.md-adjacent
// infra notes) — 4 photos x 2MB stays well under that after base64's
// ~1.37x expansion (~11MB), with headroom for the rest of the form
// fields. See BLOCKERS.md.
const MAX_PHOTOS = 4;
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
};

// A classified auto-expires 30 days after posting — see BLOCKERS.md for
// why 30 (not user-configurable, unlike jobs.expiresAt).
const LISTING_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

// Rate-limited by userId, not IP (unlike the LLH form's anonymous public
// endpoint) — classifieds.create is protectedProcedure, so the caller is
// already identified; keying on userId is more precise than IP and
// avoids penalizing a shared-network household/office for one member's
// posting activity. 5 posts/24h is generous for a real person listing a
// handful of items while still meaningfully throttling a spam account.
// See BLOCKERS.md.
const CREATE_LIMIT = 5;
const CREATE_WINDOW_SECONDS = 24 * 60 * 60;

// Same contactInfoVisible pattern as members/businesses/jobs — reused
// deliberately, not reinvented.
function toDetail(row: typeof classifieds.$inferSelect, isAuthed: boolean) {
  if (isAuthed) return { ...row, contactInfoVisible: true as const };
  return { ...row, contactPhone: null, contactInfoVisible: false as const };
}

const notExpired = gte(classifieds.expiresAt, new Date());

export const classifiedsRouter = createTRPCRouter({
  list: publicProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        search: z.string().trim().max(100).optional(),
        category: z.enum(CLASSIFIED_CATEGORY_VALUES).optional(),
        uaeArea: z.enum(UAE_AREA_VALUES).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const conditions = [eq(classifieds.status, 'active'), notExpired];
      if (input.category) conditions.push(eq(classifieds.category, input.category));
      if (input.uaeArea) conditions.push(eq(classifieds.uaeArea, input.uaeArea));
      if (input.search) {
        const term = `%${input.search}%`;
        conditions.push(or(ilike(classifieds.title, term), ilike(classifieds.description, term))!);
      }
      const where = and(...conditions);

      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select({
            id: classifieds.id,
            title: classifieds.title,
            category: classifieds.category,
            price: classifieds.price,
            uaeArea: classifieds.uaeArea,
            photoUrls: classifieds.photoUrls,
            createdAt: classifieds.createdAt,
            posterIsVerified: members.isVerified,
          })
          .from(classifieds)
          .leftJoin(members, eq(members.userId, classifieds.posterId))
          .where(where)
          .orderBy(desc(classifieds.createdAt))
          .limit(PAGE_SIZE)
          .offset((input.page - 1) * PAGE_SIZE),
        ctx.db.select({ total: count() }).from(classifieds).where(where),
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
        .select({ classified: classifieds, posterIsVerified: members.isVerified })
        .from(classifieds)
        .leftJoin(members, eq(members.userId, classifieds.posterId))
        .where(eq(classifieds.id, input.id))
        .limit(1);
      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Listing not found' });

      // The owner and admins can still open their own sold/expired listing
      // (e.g. right after clicking "Mark as sold") — everyone else only
      // sees active, not-yet-expired listings, same as `list`.
      const isOwnerOrAdmin = ctx.userId === row.classified.posterId || ctx.session?.user?.role === 'admin';
      if (!isOwnerOrAdmin && (row.classified.status !== 'active' || row.classified.expiresAt < new Date())) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Listing not found' });
      }

      return { ...toDetail(row.classified, !!ctx.session?.user), posterIsVerified: !!row.posterIsVerified };
    }),

  create: protectedProcedure
    .input(
      z.object({
        title: z.string().trim().min(2).max(200),
        category: z.enum(CLASSIFIED_CATEGORY_VALUES).default('other'),
        price: z.number().int().min(0).optional(),
        description: z.string().trim().min(10).max(4000),
        uaeArea: z.enum(UAE_AREA_VALUES),
        contactPhone: z.string().trim().min(6).max(30),
        photos: z
          .array(
            z.object({
              filename: z.string().trim().min(1).max(255),
              contentType: z.enum(['image/jpeg', 'image/png', 'image/gif', 'image/webp']),
              dataBase64: z.string().min(1),
            })
          )
          .max(MAX_PHOTOS)
          .optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Checked first, before any validation/upload work — same reasoning
      // as llhRegistrations.create (BLOCKERS.md #88): a script fuzzing
      // garbage payloads burns through the same budget as one sending
      // well-formed requests.
      const rateLimit = await checkRateLimit(`classifieds:create:user:${ctx.userId}`, CREATE_LIMIT, CREATE_WINDOW_SECONDS);
      if (!rateLimit.allowed) {
        throw new TRPCError({
          code: 'TOO_MANY_REQUESTS',
          message: `You've posted the maximum number of classifieds for now. Please try again in about ${formatRetryAfter(rateLimit.retryAfterSeconds)}.`,
        });
      }

      const photoUrls: string[] = [];
      for (const photo of input.photos ?? []) {
        const buffer = Buffer.from(photo.dataBase64, 'base64');
        if (buffer.length === 0) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'One of the photos is empty.' });
        }
        if (buffer.length > MAX_PHOTO_BYTES) {
          throw new TRPCError({ code: 'PAYLOAD_TOO_LARGE', message: 'Each photo must be 2MB or smaller.' });
        }
        const ext = MIME_TO_EXT[photo.contentType];
        const key = `classifieds/${randomUUID()}.${ext}`;
        photoUrls.push(await uploadBuffer(buffer, key, photo.contentType));
      }

      const now = new Date();
      const [created] = await ctx.db
        .insert(classifieds)
        .values({
          posterId: ctx.userId,
          title: input.title,
          category: input.category,
          price: input.price ?? null,
          description: input.description,
          uaeArea: input.uaeArea,
          photoUrls: photoUrls.length > 0 ? photoUrls : null,
          contactPhone: input.contactPhone,
          status: 'active',
          expiresAt: new Date(now.getTime() + LISTING_LIFETIME_MS),
        })
        .returning({ id: classifieds.id });

      return created;
    }),

  // Owner-only — checked against ctx.userId, not just "any signed-in
  // user." A non-owner gets the same NOT_FOUND as a nonexistent id
  // rather than a distinguishing FORBIDDEN, so this can't be used to
  // probe which ids exist.
  markSold: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [updated] = await ctx.db
        .update(classifieds)
        .set({ status: 'sold', updatedAt: new Date() })
        .where(and(eq(classifieds.id, input.id), eq(classifieds.posterId, ctx.userId)))
        .returning();

      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Listing not found' });
      return updated;
    }),

  // Dashboard-backing (Phase: User Dashboard) — every status, not just
  // active, so the owner sees their sold/expired listings too. Scoped to
  // ctx.userId with no id input at all, so there's no id-guessing
  // surface here the way there is on markSold/update/delete.
  myListings: protectedProcedure.query(async ({ ctx }) => {
    return ctx.db
      .select()
      .from(classifieds)
      .where(eq(classifieds.posterId, ctx.userId))
      .orderBy(desc(classifieds.createdAt))
      .limit(50);
  }),

  // Owner-editable content fields — same ownership WHERE-clause pattern
  // as markSold (id AND posterId=ctx.userId, NOT_FOUND on mismatch, not
  // FORBIDDEN). Status changes go through markSold specifically, not
  // this — keeps "mark as sold" as one deliberate action rather than a
  // side effect of a general edit.
  update: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        title: z.string().trim().min(2).max(200).optional(),
        category: z.enum(CLASSIFIED_CATEGORY_VALUES).optional(),
        price: z.number().int().min(0).nullable().optional(),
        description: z.string().trim().min(10).max(4000).optional(),
        uaeArea: z.enum(UAE_AREA_VALUES).optional(),
        contactPhone: z.string().trim().min(6).max(30).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...patch } = input;
      const [updated] = await ctx.db
        .update(classifieds)
        .set({ ...patch, updatedAt: new Date() })
        .where(and(eq(classifieds.id, id), eq(classifieds.posterId, ctx.userId)))
        .returning();

      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Listing not found' });
      return updated;
    }),

  // Owner-only delete — same photo cleanup as adminDelete.
  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [deleted] = await ctx.db
        .delete(classifieds)
        .where(and(eq(classifieds.id, input.id), eq(classifieds.posterId, ctx.userId)))
        .returning({ id: classifieds.id, photoUrls: classifieds.photoUrls });

      if (!deleted) throw new TRPCError({ code: 'NOT_FOUND', message: 'Listing not found' });

      for (const url of deleted.photoUrls ?? []) {
        await deleteStoredFile(url);
      }
      return { id: deleted.id };
    }),

  // Admin-only from here — role==='admin' enforced by adminProcedure
  // itself (Phase 7 pattern), not just hidden behind the /admin UI. Sees
  // every status and expired listings, not just active ones.
  adminList: adminProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        search: z.string().trim().max(100).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const where = input.search
        ? or(ilike(classifieds.title, `%${input.search}%`), ilike(classifieds.description, `%${input.search}%`))
        : undefined;

      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select({
            classified: classifieds,
            posterMemberId: members.id,
            posterName: members.name,
            posterIsVerified: members.isVerified,
          })
          .from(classifieds)
          .leftJoin(members, eq(members.userId, classifieds.posterId))
          .where(where)
          .orderBy(desc(classifieds.createdAt))
          .limit(ADMIN_PAGE_SIZE)
          .offset((input.page - 1) * ADMIN_PAGE_SIZE),
        ctx.db.select({ total: count() }).from(classifieds).where(where),
      ]);

      const total = totalRows[0]?.total ?? 0;
      return {
        items: rows.map((r) => ({
          ...r.classified,
          posterMemberId: r.posterMemberId,
          posterName: r.posterName,
          posterIsVerified: !!r.posterIsVerified,
        })),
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
        title: z.string().trim().min(2).max(200).optional(),
        category: z.enum(CLASSIFIED_CATEGORY_VALUES).optional(),
        price: z.number().int().min(0).nullable().optional(),
        description: z.string().trim().min(10).max(4000).optional(),
        uaeArea: z.enum(UAE_AREA_VALUES).optional(),
        contactPhone: z.string().trim().min(6).max(30).optional(),
        status: z.enum(classifiedStatusEnum.enumValues).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...patch } = input;
      const [updated] = await ctx.db
        .update(classifieds)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(classifieds.id, id))
        .returning();

      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Listing not found' });
      return updated;
    }),

  // Removes inappropriate listings (Phase brief task 6) — also cleans up
  // any uploaded photos, same pattern as gallery.adminDelete.
  adminDelete: adminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [deleted] = await ctx.db
        .delete(classifieds)
        .where(eq(classifieds.id, input.id))
        .returning({ id: classifieds.id, photoUrls: classifieds.photoUrls });

      if (!deleted) throw new TRPCError({ code: 'NOT_FOUND', message: 'Listing not found' });

      for (const url of deleted.photoUrls ?? []) {
        await deleteStoredFile(url);
      }
      return { id: deleted.id };
    }),
});
