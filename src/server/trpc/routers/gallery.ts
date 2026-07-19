import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, count, desc, eq, sql } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure, adminProcedure } from '@/server/trpc/trpc';
import { galleryImages } from '@/server/db/schema';
import { uploadBuffer, deleteStoredFile } from '@/lib/storage';
import { getImageDimensions } from '@/lib/image-processing';

const PAGE_SIZE = 24;
const ADMIN_PAGE_SIZE = 30;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB — a browser upload, not a bulk migration

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
};

export const galleryRouter = createTRPCRouter({
  list: publicProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        tag: z.string().trim().min(1).max(60).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const conditions = [eq(galleryImages.isPublished, true)];
      if (input.tag) {
        conditions.push(sql`${galleryImages.tags} @> ARRAY[${input.tag}]::text[]`);
      }
      const where = and(...conditions);

      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select({
            id: galleryImages.id,
            title: galleryImages.title,
            caption: galleryImages.caption,
            url: galleryImages.url,
            width: galleryImages.width,
            height: galleryImages.height,
            tags: galleryImages.tags,
            takenAt: galleryImages.takenAt,
            createdAt: galleryImages.createdAt,
          })
          .from(galleryImages)
          .where(where)
          .orderBy(desc(galleryImages.takenAt), desc(galleryImages.createdAt))
          .limit(PAGE_SIZE)
          .offset((input.page - 1) * PAGE_SIZE),
        ctx.db.select({ total: count() }).from(galleryImages).where(where),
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
        .from(galleryImages)
        .where(and(eq(galleryImages.id, input.id), eq(galleryImages.isPublished, true)))
        .limit(1);

      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Image not found' });

      return row;
    }),

  // Admin-only from here — role==='admin' enforced by adminProcedure itself
  // (Phase 7 task 7), not just hidden behind the /admin UI.
  adminList: adminProcedure
    .input(z.object({ page: z.number().int().min(1).default(1) }))
    .query(async ({ ctx, input }) => {
      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select()
          .from(galleryImages)
          .orderBy(desc(galleryImages.createdAt))
          .limit(ADMIN_PAGE_SIZE)
          .offset((input.page - 1) * ADMIN_PAGE_SIZE),
        ctx.db.select({ total: count() }).from(galleryImages),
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

  adminUpload: adminProcedure
    .input(
      z.object({
        title: z.string().trim().min(1).max(255),
        caption: z.string().trim().max(2000).optional(),
        tags: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
        isPublished: z.boolean().default(true),
        filename: z.string().trim().min(1).max(255),
        contentType: z.enum(['image/jpeg', 'image/png', 'image/gif', 'image/webp']),
        dataBase64: z.string().min(1),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const buffer = Buffer.from(input.dataBase64, 'base64');
      if (buffer.length === 0) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Empty file' });
      }
      if (buffer.length > MAX_UPLOAD_BYTES) {
        throw new TRPCError({ code: 'PAYLOAD_TOO_LARGE', message: 'Image must be 5MB or smaller' });
      }

      const ext = MIME_TO_EXT[input.contentType];
      const key = `gallery/${randomUUID()}.${ext}`;
      const url = await uploadBuffer(buffer, key, input.contentType);
      // Optimization Phase 2 — the masonry gallery grid needs real
      // final dimensions to render via next/image without layout
      // shift; see getImageDimensions' own comment for why this is
      // computed from the original buffer rather than re-reading
      // uploadBuffer's output.
      const dimensions = await getImageDimensions(buffer);

      const [created] = await ctx.db
        .insert(galleryImages)
        .values({
          title: input.title,
          caption: input.caption ?? null,
          url,
          width: dimensions?.width ?? null,
          height: dimensions?.height ?? null,
          uploadedBy: ctx.userId,
          isPublished: input.isPublished,
          tags: input.tags && input.tags.length > 0 ? input.tags : null,
        })
        .returning();

      return created;
    }),

  adminUpdate: adminProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        title: z.string().trim().min(1).max(255).optional(),
        caption: z.string().trim().max(2000).nullable().optional(),
        tags: z.array(z.string().trim().min(1).max(60)).max(20).nullable().optional(),
        isPublished: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...patch } = input;
      const [updated] = await ctx.db
        .update(galleryImages)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(galleryImages.id, id))
        .returning();

      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Image not found' });
      return updated;
    }),

  adminDelete: adminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [deleted] = await ctx.db
        .delete(galleryImages)
        .where(eq(galleryImages.id, input.id))
        .returning({ id: galleryImages.id, url: galleryImages.url });

      if (!deleted) throw new TRPCError({ code: 'NOT_FOUND', message: 'Image not found' });

      await deleteStoredFile(deleted.url);
      return { id: deleted.id };
    }),
});
