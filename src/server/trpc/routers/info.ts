import { submitToIndexNow } from '@/lib/indexnow';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, count, desc, eq, ilike, inArray, lt, ne, or, sql } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure, adminProcedure } from '@/server/trpc/trpc';
import { infoArticles, infoKindEnum, infoStatusEnum } from '@/server/db/schema/info';
import { GUIDES_CHECKED, STARTER_GUIDES } from '@/lib/starter-guides';
import { INFO_CATEGORIES, isInfoCategory } from '@/lib/info-categories';
import { htmlToPlainText } from '@/lib/sanitize-html';
import { db } from '@/server/db';

const PAGE_SIZE = 12;
const ADMIN_PAGE_SIZE = 30;
const STALE_AFTER_MS = 365 * 24 * 60 * 60 * 1000;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const UNIQUE_VIOLATION = '23505';

// Public reads select only these columns — authorId, reviewNote and
// reviewedBy are admin-only and must never leave the server.
const publicCard = {
  id: infoArticles.id,
  title: infoArticles.title,
  slug: infoArticles.slug,
  summary: infoArticles.summary,
  category: infoArticles.category,
  kind: infoArticles.kind,
  sourceName: infoArticles.sourceName,
  lastVerifiedAt: infoArticles.lastVerifiedAt,
  publishedAt: infoArticles.publishedAt,
  language: infoArticles.language,
};

// Escape LIKE wildcards so a user search for "50%" or "a_b" matches literally.
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

function isHttpsUrl(value: string | null | undefined): boolean {
  if (!value) return false;
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 200);
  return base || 'guide';
}

// Keeps the first free slug: "housing-guide", then "-2", "-3", …
async function uniqueSlug(dbClient: typeof db, base: string, excludeId?: string): Promise<string> {
  for (let n = 1; ; n++) {
    const candidate = n === 1 ? base : `${base}-${n}`;
    const [hit] = await dbClient
      .select({ id: infoArticles.id })
      .from(infoArticles)
      .where(and(eq(infoArticles.slug, candidate), excludeId ? ne(infoArticles.id, excludeId) : undefined))
      .limit(1);
    if (!hit) return candidate;
  }
}

// Rule: a verified guide cannot be published without a named source, an
// https source link and a last-verified date. Community tips are exempt
// from this check but still need admin approval to appear.
function assertPublishable(article: {
  kind: string;
  sourceName: string | null;
  sourceUrl: string | null;
  lastVerifiedAt: Date | null;
}) {
  if (article.kind !== 'verified') return;
  if (!article.sourceName?.trim()) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: 'Verified guides need a source name before publishing.' });
  }
  if (!isHttpsUrl(article.sourceUrl)) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: 'Verified guides need an https source link before publishing.' });
  }
  if (!article.lastVerifiedAt) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: 'Verified guides need a "last verified" date before publishing.' });
  }
}

function parseVerifiedDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: 'Last verified date is not a valid date.' });
  }
  return date;
}

const httpUrlSchema = z
  .string()
  .trim()
  .max(2000)
  .refine((value) => /^https?:\/\//i.test(value), 'Source link must start with http:// or https://')
  .optional()
  .nullable();

const articleFields = z.object({
  kind: z.enum(infoKindEnum.enumValues).default('verified'),
  category: z.string().refine(isInfoCategory, 'Choose a valid category.'),
  title: z.string().trim().min(3).max(255),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(200)
    .regex(SLUG_REGEX, 'Use lowercase letters, numbers, and hyphens only.')
    .optional(),
  summary: z.string().trim().max(320).optional().nullable(),
  content: z.string().trim().min(20).max(20000),
  sourceName: z.string().trim().max(160).optional().nullable(),
  sourceUrl: httpUrlSchema,
  lastVerifiedAt: z.string().trim().max(32).optional().nullable(),
  language: z.enum(['en', 'ml']).default('en'),
  metaTitle: z.string().trim().max(255).optional().nullable(),
  metaDescription: z.string().trim().max(320).optional().nullable(),
});

export const infoRouter = createTRPCRouter({
  // ── Public: published only ────────────────────────────────────────────
  categories: publicProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select({ category: infoArticles.category, total: count() })
      .from(infoArticles)
      .where(eq(infoArticles.status, 'published'))
      .groupBy(infoArticles.category);
    const counts = new Map(rows.map((row) => [row.category, row.total]));
    return INFO_CATEGORIES.map((category) => ({ ...category, count: counts.get(category.slug) ?? 0 }));
  }),

  list: publicProcedure
    .input(
      z.object({
        category: z.string().refine(isInfoCategory).optional(),
        kind: z.enum(infoKindEnum.enumValues).optional(),
        q: z.string().trim().max(100).optional(),
        limit: z.number().int().min(1).max(24).default(PAGE_SIZE),
        // "<publishedAt ISO>|<id>" from the previous page's last row.
        cursor: z.string().max(100).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const conditions = [eq(infoArticles.status, 'published')];
      if (input.category) conditions.push(eq(infoArticles.category, input.category));
      if (input.kind) conditions.push(eq(infoArticles.kind, input.kind));
      if (input.q) {
        const pattern = `%${escapeLike(input.q)}%`;
        const match = or(ilike(infoArticles.title, pattern), ilike(infoArticles.summary, pattern));
        if (match) conditions.push(match);
      }
      if (input.cursor) {
        const [ts, id] = input.cursor.split('|');
        const when = ts ? new Date(ts) : null;
        if (!when || Number.isNaN(when.getTime()) || !id) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invalid cursor.' });
        }
        const older = lt(infoArticles.publishedAt, when);
        const tieBreak = and(eq(infoArticles.publishedAt, when), lt(infoArticles.id, id));
        const page = or(older, tieBreak);
        if (page) conditions.push(page);
      }

      const rows = await ctx.db
        .select(publicCard)
        .from(infoArticles)
        .where(and(...conditions))
        .orderBy(desc(infoArticles.publishedAt), desc(infoArticles.id))
        .limit(input.limit + 1);

      const hasMore = rows.length > input.limit;
      const items = hasMore ? rows.slice(0, input.limit) : rows;
      const last = items[items.length - 1];
      const nextCursor = hasMore && last?.publishedAt ? `${last.publishedAt.toISOString()}|${last.id}` : null;
      return { items, nextCursor };
    }),

  getBySlug: publicProcedure
    .input(z.object({ slug: z.string().trim().min(1).max(255) }))
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select({
          ...publicCard,
          content: infoArticles.content,
          sourceUrl: infoArticles.sourceUrl,
          views: infoArticles.views,
          metaTitle: infoArticles.metaTitle,
          metaDescription: infoArticles.metaDescription,
        })
        .from(infoArticles)
        .where(and(eq(infoArticles.slug, input.slug), eq(infoArticles.status, 'published')))
        .limit(1);

      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Guide not found' });

      // Display-only counter, same as news.getBySlug.
      await ctx.db
        .update(infoArticles)
        .set({ views: sql`${infoArticles.views} + 1` })
        .where(eq(infoArticles.id, row.id));

      const stale = row.lastVerifiedAt ? Date.now() - row.lastVerifiedAt.getTime() > STALE_AFTER_MS : false;
      return { ...row, stale };
    }),

  // ── Admin only: every write goes through adminProcedure ───────────────
  adminList: adminProcedure
    .input(
      z.object({
        status: z.enum(infoStatusEnum.enumValues).optional(),
        category: z.string().refine(isInfoCategory).optional(),
        q: z.string().trim().max(100).optional(),
        page: z.number().int().min(1).default(1),
      })
    )
    .query(async ({ ctx, input }) => {
      const conditions = [];
      if (input.status) conditions.push(eq(infoArticles.status, input.status));
      if (input.category) conditions.push(eq(infoArticles.category, input.category));
      if (input.q) {
        const pattern = `%${escapeLike(input.q)}%`;
        const match = or(ilike(infoArticles.title, pattern), ilike(infoArticles.slug, pattern));
        if (match) conditions.push(match);
      }
      const where = conditions.length ? and(...conditions) : undefined;

      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select()
          .from(infoArticles)
          .where(where)
          .orderBy(desc(infoArticles.updatedAt))
          .limit(ADMIN_PAGE_SIZE)
          .offset((input.page - 1) * ADMIN_PAGE_SIZE),
        ctx.db.select({ total: count() }).from(infoArticles).where(where),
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

  adminGet: adminProcedure.input(z.object({ id: z.string().uuid() })).query(async ({ ctx, input }) => {
    const [row] = await ctx.db.select().from(infoArticles).where(eq(infoArticles.id, input.id)).limit(1);
    if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Guide not found' });
    return row;
  }),

  // Create (no id) or update (id). Saving never publishes; a new guide
  // always starts as a draft, and status is left alone on update.
  /** How many of the ready guides are not in the Info Hub yet, in any status. */
  adminStarterLeft: adminProcedure.query(async ({ ctx }) => {
    const have = await ctx.db.$count(infoArticles, inArray(infoArticles.slug, STARTER_GUIDES.map((g) => g.slug)));
    return STARTER_GUIDES.length - have;
  }),

  /** Adds the missing ready guides for checking. Nothing becomes public, and a guide that is there already is not touched. */
  adminAddStarter: adminProcedure.mutation(async ({ ctx }) => {
    const added = await ctx.db
      .insert(infoArticles)
      .values(STARTER_GUIDES.map((g) => ({ ...g, authorId: ctx.userId, status: 'pending_review' as const, lastVerifiedAt: new Date(GUIDES_CHECKED) })))
      .onConflictDoNothing({ target: infoArticles.slug })
      .returning({ id: infoArticles.id });
    return { added: added.length };
  }),

  adminSave: adminProcedure
    .input(articleFields.extend({ id: z.string().uuid().optional() }))
    .mutation(async ({ ctx, input }) => {
      const lastVerifiedAt = parseVerifiedDate(input.lastVerifiedAt);
      const title = htmlToPlainText(input.title);
      const content = htmlToPlainText(input.content);
      if (content.length < 20) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Guide content is too short after cleaning.' });
      }

      const slug = await uniqueSlug(ctx.db, slugify(input.slug ?? title), input.id);
      const values = {
        kind: input.kind,
        category: input.category,
        title,
        slug,
        summary: input.summary ? htmlToPlainText(input.summary) || null : null,
        content,
        sourceName: input.sourceName ? htmlToPlainText(input.sourceName) || null : null,
        sourceUrl: input.sourceUrl || null,
        lastVerifiedAt,
        language: input.language,
        metaTitle: input.metaTitle ? htmlToPlainText(input.metaTitle) || null : null,
        metaDescription: input.metaDescription ? htmlToPlainText(input.metaDescription) || null : null,
        updatedAt: new Date(),
      };

      try {
        if (input.id) {
          const [updated] = await ctx.db
            .update(infoArticles)
            .set(values)
            .where(eq(infoArticles.id, input.id))
            .returning();
          if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Guide not found' });
          return updated;
        }
        const [created] = await ctx.db
          .insert(infoArticles)
          .values({ ...values, authorId: ctx.userId, status: 'draft' })
          .returning();
        return created;
      } catch (err) {
        if (err && typeof err === 'object' && 'code' in err && err.code === UNIQUE_VIOLATION) {
          throw new TRPCError({ code: 'CONFLICT', message: 'That slug was just taken — save again.' });
        }
        throw err;
      }
    }),

  adminPublish: adminProcedure.input(z.object({ id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    const [article] = await ctx.db.select().from(infoArticles).where(eq(infoArticles.id, input.id)).limit(1);
    if (!article) throw new TRPCError({ code: 'NOT_FOUND', message: 'Guide not found' });

    assertPublishable(article);

    const now = new Date();
    const [published] = await ctx.db
      .update(infoArticles)
      .set({
        status: 'published',
        publishedAt: article.publishedAt ?? now,
        reviewedBy: ctx.userId,
        reviewedAt: now,
        reviewNote: null,
        updatedAt: now,
      })
      .where(eq(infoArticles.id, input.id))
      .returning();
    if (published) void submitToIndexNow([`/info/${published.category}/${published.slug}`, '/info']);
    return published;
  }),

  adminReject: adminProcedure
    .input(z.object({ id: z.string().uuid(), note: z.string().trim().min(3).max(1000) }))
    .mutation(async ({ ctx, input }) => {
      const now = new Date();
      const [rejected] = await ctx.db
        .update(infoArticles)
        .set({ status: 'rejected', reviewNote: input.note, reviewedBy: ctx.userId, reviewedAt: now, updatedAt: now })
        .where(eq(infoArticles.id, input.id))
        .returning();
      if (!rejected) throw new TRPCError({ code: 'NOT_FOUND', message: 'Guide not found' });
      return rejected;
    }),

  adminArchive: adminProcedure.input(z.object({ id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
    const [archived] = await ctx.db
      .update(infoArticles)
      .set({ status: 'archived', updatedAt: new Date() })
      .where(eq(infoArticles.id, input.id))
      .returning();
    if (!archived) throw new TRPCError({ code: 'NOT_FOUND', message: 'Guide not found' });
    return archived;
  }),

  // Records that an admin re-checked the official source today (or on the
  // given date). Clears the "May be out of date" banner once it is recent.
  adminMarkVerified: adminProcedure
    .input(z.object({ id: z.string().uuid(), lastVerifiedAt: z.string().trim().max(32).optional() }))
    .mutation(async ({ ctx, input }) => {
      const verifiedAt = parseVerifiedDate(input.lastVerifiedAt) ?? new Date();
      const [updated] = await ctx.db
        .update(infoArticles)
        .set({ lastVerifiedAt: verifiedAt, updatedAt: new Date() })
        .where(eq(infoArticles.id, input.id))
        .returning();
      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Guide not found' });
      return updated;
    }),
});
