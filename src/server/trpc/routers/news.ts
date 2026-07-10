import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, count, desc, eq, ne, sql } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure, adminProcedure } from '@/server/trpc/trpc';
import { db } from '@/server/db';
import { posts } from '@/server/db/schema';
import { postCategoryEnum, postStatusEnum } from '@/server/db/schema/enums';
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

// Lowercase, hyphen-separated, no leading/trailing/double hyphens —
// admin-supplied (not auto-random like events.slug), so it needs a real
// format check plus a real uniqueness check that can actually fail (see
// BLOCKERS.md for why this differs from events' random-suffixed slugs).
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const slugSchema = z.string().trim().min(3).max(255).regex(SLUG_REGEX, 'Use lowercase letters, numbers, and hyphens only.');

// Postgres unique_violation — backstops the pre-check below against a
// race between two concurrent admin saves of the same slug, same
// two-layer pattern as llhRegistrations' Emirates ID uniqueness.
const UNIQUE_VIOLATION = '23505';

async function assertSlugAvailable(dbClient: typeof db, slug: string, excludeId?: string) {
  const conditions = [eq(posts.slug, slug)];
  if (excludeId) conditions.push(ne(posts.id, excludeId));
  const [existing] = await dbClient.select({ id: posts.id }).from(posts).where(and(...conditions)).limit(1);
  if (existing) {
    throw new TRPCError({ code: 'CONFLICT', message: 'That slug is already in use — choose a different one.' });
  }
}

export const newsRouter = createTRPCRouter({
  list: publicProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        category: z.enum(postCategoryEnum.enumValues).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const conditions = [eq(posts.status, 'published')];
      if (input.category) conditions.push(eq(posts.category, input.category));
      const where = and(...conditions);

      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select({
            id: posts.id,
            title: posts.title,
            slug: posts.slug,
            excerpt: posts.excerpt,
            category: posts.category,
            featuredImage: posts.featuredImage,
            publishedAt: posts.publishedAt,
          })
          .from(posts)
          .where(where)
          .orderBy(desc(posts.publishedAt))
          .limit(PAGE_SIZE)
          .offset((input.page - 1) * PAGE_SIZE),
        ctx.db.select({ total: count() }).from(posts).where(where),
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

  getBySlug: publicProcedure
    .input(z.object({ slug: z.string().trim().min(1) }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select()
        .from(posts)
        .where(and(eq(posts.slug, input.slug), eq(posts.status, 'published')))
        .limit(1);

      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Post not found' });

      // views is display-only, no dedup/rate-limit — matches jobs.getById.
      await ctx.db
        .update(posts)
        .set({ views: sql`${posts.views} + 1` })
        .where(eq(posts.id, row.id));

      return row;
    }),

  // Admin-only from here — role==='admin' enforced by adminProcedure
  // itself (Phase 7 pattern), not just hidden behind the /admin UI.
  // Admin-curated content, not user-submitted (unlike Classifieds) — no
  // rate limiting needed, see BLOCKERS.md.
  adminList: adminProcedure
    .input(z.object({ page: z.number().int().min(1).default(1) }))
    .query(async ({ ctx, input }) => {
      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select()
          .from(posts)
          .orderBy(desc(posts.createdAt))
          .limit(ADMIN_PAGE_SIZE)
          .offset((input.page - 1) * ADMIN_PAGE_SIZE),
        ctx.db.select({ total: count() }).from(posts),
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

  adminCreate: adminProcedure
    .input(
      z.object({
        title: z.string().trim().min(2).max(255),
        slug: slugSchema,
        excerpt: z.string().trim().max(320).optional(),
        content: z.string().trim().min(20).max(20000),
        category: z.enum(postCategoryEnum.enumValues).default('general'),
        status: z.enum(postStatusEnum.enumValues).default('draft'),
        coverImage: z
          .object({
            filename: z.string().trim().min(1).max(255),
            contentType: z.enum(['image/jpeg', 'image/png', 'image/gif', 'image/webp']),
            dataBase64: z.string().min(1),
          })
          .optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await assertSlugAvailable(ctx.db, input.slug);

      let featuredImage: string | null = null;
      if (input.coverImage) {
        const buffer = Buffer.from(input.coverImage.dataBase64, 'base64');
        if (buffer.length === 0) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Cover image is empty' });
        if (buffer.length > MAX_UPLOAD_BYTES) {
          throw new TRPCError({ code: 'PAYLOAD_TOO_LARGE', message: 'Cover image must be 5MB or smaller' });
        }
        const ext = MIME_TO_EXT[input.coverImage.contentType];
        const key = `news/${randomUUID()}.${ext}`;
        featuredImage = await uploadBuffer(buffer, key, input.coverImage.contentType);
      }

      try {
        const [created] = await ctx.db
          .insert(posts)
          .values({
            authorId: ctx.userId,
            title: input.title,
            slug: input.slug,
            excerpt: input.excerpt ?? null,
            content: input.content,
            category: input.category,
            featuredImage,
            status: input.status,
            publishedAt: input.status === 'published' ? new Date() : null,
          })
          .returning();

        return created;
      } catch (err) {
        if (err && typeof err === 'object' && 'code' in err && err.code === UNIQUE_VIOLATION) {
          throw new TRPCError({ code: 'CONFLICT', message: 'That slug is already in use — choose a different one.' });
        }
        throw err;
      }
    }),

  adminUpdate: adminProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        title: z.string().trim().min(2).max(255).optional(),
        slug: slugSchema.optional(),
        excerpt: z.string().trim().max(320).nullable().optional(),
        content: z.string().trim().min(20).max(20000).optional(),
        category: z.enum(postCategoryEnum.enumValues).optional(),
        status: z.enum(postStatusEnum.enumValues).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...patch } = input;

      if (patch.slug) {
        await assertSlugAvailable(ctx.db, patch.slug, id);
      }

      // Publishing for the first time stamps publishedAt; re-saving an
      // already-published post, or saving as a draft, leaves it alone.
      let publishedAtPatch: { publishedAt: Date } | Record<string, never> = {};
      if (patch.status === 'published') {
        const [existing] = await ctx.db.select({ publishedAt: posts.publishedAt }).from(posts).where(eq(posts.id, id)).limit(1);
        if (existing && !existing.publishedAt) {
          publishedAtPatch = { publishedAt: new Date() };
        }
      }

      try {
        const [updated] = await ctx.db
          .update(posts)
          .set({ ...patch, ...publishedAtPatch, updatedAt: new Date() })
          .where(eq(posts.id, id))
          .returning();

        if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Post not found' });
        return updated;
      } catch (err) {
        if (err && typeof err === 'object' && 'code' in err && err.code === UNIQUE_VIOLATION) {
          throw new TRPCError({ code: 'CONFLICT', message: 'That slug is already in use — choose a different one.' });
        }
        throw err;
      }
    }),

  adminDelete: adminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [deleted] = await ctx.db
        .delete(posts)
        .where(eq(posts.id, input.id))
        .returning({ id: posts.id, featuredImage: posts.featuredImage });

      if (!deleted) throw new TRPCError({ code: 'NOT_FOUND', message: 'Post not found' });

      if (deleted.featuredImage) await deleteStoredFile(deleted.featuredImage);
      return { id: deleted.id };
    }),
});
