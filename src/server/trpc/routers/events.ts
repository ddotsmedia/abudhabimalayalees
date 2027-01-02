import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, asc, count, desc, eq, gte, ilike, lt, sql } from 'drizzle-orm';
import { createTRPCRouter, publicProcedure, protectedProcedure, adminProcedure } from '@/server/trpc/trpc';
import { events, organisations } from '@/server/db/schema';
import { eventCategoryEnum, eventTypeEnum, eventStatusEnum } from '@/server/db/schema/enums';
import { uploadBuffer, guessImageExtension, deleteStoredFile } from '@/lib/storage';
import { awardBadgesForUser } from '@/lib/badges/award-engine';
import { checkRateLimit, formatRetryAfter } from '@/lib/rate-limit';

// Member event submissions: per user, hourly (REGISTRATION-AUDIT FIX-PLAN 5).
const CREATE_LIMIT = 5;
const CREATE_WINDOW_SECONDS = 60 * 60;

const PAGE_SIZE = 12;
const ADMIN_PAGE_SIZE = 30;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
};

// Same contactInfoVisible pattern as Phase 3-5 (members/businesses/jobs) —
// contactEmail/contactPhone are the same class of contact-scraping-prone
// field, just on an events row instead of a person/business/job listing.
function toDetail(row: typeof events.$inferSelect, isAuthed: boolean) {
  if (isAuthed) return { ...row, contactInfoVisible: true as const };
  return { ...row, contactEmail: null, contactPhone: null, contactInfoVisible: false as const };
}

async function uploadCoverImage(input: {
  filename: string;
  contentType: keyof typeof MIME_TO_EXT;
  dataBase64: string;
}) {
  const buffer = Buffer.from(input.dataBase64, 'base64');
  if (buffer.length === 0) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Empty file' });
  if (buffer.length > MAX_UPLOAD_BYTES) {
    throw new TRPCError({ code: 'PAYLOAD_TOO_LARGE', message: 'Image must be 5MB or smaller' });
  }
  const ext = MIME_TO_EXT[input.contentType] ?? guessImageExtension(input.filename);
  const key = `events/${randomUUID()}.${ext}`;
  return uploadBuffer(buffer, key, input.contentType);
}

export const eventsRouter = createTRPCRouter({
  list: publicProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        when: z.enum(['upcoming', 'past']).default('upcoming'),
        category: z.enum(eventCategoryEnum.enumValues).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const now = new Date();
      const conditions = [
        eq(events.status, 'published'),
        input.when === 'upcoming' ? gte(events.startDate, now) : lt(events.startDate, now),
      ];
      if (input.category) conditions.push(eq(events.category, input.category));
      const where = and(...conditions);

      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select({
            id: events.id,
            title: events.title,
            slug: events.slug,
            shortDescription: events.shortDescription,
            category: events.category,
            eventType: events.eventType,
            startDate: events.startDate,
            endDate: events.endDate,
            venue: events.venue,
            city: events.city,
            featuredImage: events.featuredImage,
            isFree: events.isFree,
            priceAmount: events.priceAmount,
            priceCurrency: events.priceCurrency,
          })
          .from(events)
          .where(where)
          .orderBy(input.when === 'upcoming' ? asc(events.startDate) : desc(events.startDate))
          .limit(PAGE_SIZE)
          .offset((input.page - 1) * PAGE_SIZE),
        ctx.db.select({ total: count() }).from(events).where(where),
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
      // The organiser is an approved organisation or nobody: members' names are never public.
      const [row] = await ctx.db
        .select({ event: events, organizerName: organisations.name, organisationSlug: organisations.slug })
        .from(events)
        .leftJoin(organisations, and(eq(organisations.id, events.organisationId), eq(organisations.status, 'approved')))
        .where(and(eq(events.id, input.id), eq(events.status, 'published')))
        .limit(1);

      if (!row) throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });

      await ctx.db
        .update(events)
        .set({ views: sql`${events.views} + 1` })
        .where(eq(events.id, input.id));

      return { ...toDetail(row.event, !!ctx.session?.user), organizerName: row.organizerName ?? null, organisationSlug: row.organisationSlug ?? null };
    }),

  // Any signed-in member can create, matching the legacy site's own access
  // control — verified directly against routes/events.js, not assumed:
  // POST /api/events used `authenticate` with no role check ("Private
  // (Admin/Member)"), while PUT/DELETE required being the organizer or an
  // admin. Defaults to status='draft', matching the legacy Mongoose
  // schema's own default (Job.js defaulted to 'published' instead — a
  // real difference in the source models, not an arbitrary choice here).
  // No public /events/new page is built this phase (not in the task
  // list, unlike Phase 5's /jobs/new) — see BLOCKERS.md Phase 8.
  create: protectedProcedure
    .input(
      z.object({
        title: z.string().trim().min(2).max(255),
        description: z.string().trim().min(20).max(8000),
        shortDescription: z.string().trim().max(200).optional(),
        category: z.enum(eventCategoryEnum.enumValues).default('other'),
        eventType: z.enum(eventTypeEnum.enumValues).default('offline'),
        startDate: z.string().datetime(),
        endDate: z.string().datetime(),
        venue: z.string().trim().max(500).optional(),
        city: z.string().trim().max(120).optional(),
        capacity: z.number().int().min(1).optional(),
        isFree: z.boolean().default(true),
        priceAmount: z.number().min(0).optional(),
        priceCurrency: z.enum(['AED', 'USD', 'INR']).default('AED'),
        tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
        /** Post in the name of the member's own approved organisation. */
        asOrganisation: z.boolean().default(false),
      }).refine((d) => new Date(d.endDate).getTime() >= new Date(d.startDate).getTime(), {
        message: 'End date must be on or after the start date.',
        path: ['endDate'],
      })
    )
    .mutation(async ({ ctx, input }) => {
      const rateLimit = await checkRateLimit(`events:create:user:${ctx.userId}`, CREATE_LIMIT, CREATE_WINDOW_SECONDS);
      if (!rateLimit.allowed) {
        throw new TRPCError({
          code: 'TOO_MANY_REQUESTS',
          message: `You've submitted the maximum number of events for now. Please try again in about ${formatRetryAfter(rateLimit.retryAfterSeconds)}.`,
        });
      }

      const [org] = input.asOrganisation
        ? await ctx.db.select({ id: organisations.id }).from(organisations).where(and(eq(organisations.ownerId, ctx.userId), eq(organisations.status, 'approved'))).limit(1)
        : [];
      if (input.asOrganisation && !org) throw new TRPCError({ code: 'FORBIDDEN', message: 'Your organisation is not approved yet.' });

      const slug =`${input.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${randomUUID().slice(0, 8)}`;

      const [created] = await ctx.db
        .insert(events)
        .values({
          organizerId: ctx.userId,
          organisationId: org?.id ?? null,
          title: input.title,
          slug,
          description: input.description,
          shortDescription: input.shortDescription ?? null,
          category: input.category,
          eventType: input.eventType,
          startDate: new Date(input.startDate),
          endDate: new Date(input.endDate),
          venue: input.venue ?? null,
          city: input.city ?? null,
          capacity: input.capacity ?? null,
          isFree: input.isFree,
          priceAmount: input.priceAmount != null ? String(input.priceAmount) : null,
          priceCurrency: input.priceCurrency,
          tags: input.tags && input.tags.length > 0 ? input.tags : null,
        })
        .returning({ id: events.id });

      // Profile Enhancement Phase 2.6 — "Event Organizer".
      await awardBadgesForUser(ctx.db, ctx.userId);
      return created;
    }),

  // Admin-only from here — role==='admin' enforced by adminProcedure itself
  // (Phase 7 pattern, task 6), not just hidden behind the /admin UI.
  adminList: adminProcedure
    .input(z.object({ page: z.number().int().min(1).default(1), search: z.string().trim().max(100).optional() }))
    .query(async ({ ctx, input }) => {
      const where = input.search ? ilike(events.title, `%${input.search}%`) : undefined;

      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select()
          .from(events)
          .where(where)
          .orderBy(desc(events.startDate))
          .limit(ADMIN_PAGE_SIZE)
          .offset((input.page - 1) * ADMIN_PAGE_SIZE),
        ctx.db.select({ total: count() }).from(events).where(where),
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

  // Full-field, single-step creation (title through cover image) for the
  // admin panel — the plain `create` above is deliberately minimal,
  // matching what the legacy member-facing form actually collected.
  adminCreate: adminProcedure
    .input(
      z.object({
        title: z.string().trim().min(2).max(255),
        description: z.string().trim().min(20).max(8000),
        shortDescription: z.string().trim().max(200).optional(),
        category: z.enum(eventCategoryEnum.enumValues).default('other'),
        eventType: z.enum(eventTypeEnum.enumValues).default('offline'),
        startDate: z.string().datetime(),
        endDate: z.string().datetime(),
        venue: z.string().trim().max(500).optional(),
        city: z.string().trim().max(120).optional(),
        capacity: z.number().int().min(1).optional(),
        status: z.enum(eventStatusEnum.enumValues).default('draft'),
        isFree: z.boolean().default(true),
        priceAmount: z.number().min(0).optional(),
        priceCurrency: z.enum(['AED', 'USD', 'INR']).default('AED'),
        tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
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
      const slug = `${input.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${randomUUID().slice(0, 8)}`;
      const featuredImage = input.coverImage ? await uploadCoverImage(input.coverImage) : null;

      const [created] = await ctx.db
        .insert(events)
        .values({
          organizerId: ctx.userId,
          title: input.title,
          slug,
          description: input.description,
          shortDescription: input.shortDescription ?? null,
          category: input.category,
          eventType: input.eventType,
          startDate: new Date(input.startDate),
          endDate: new Date(input.endDate),
          venue: input.venue ?? null,
          city: input.city ?? null,
          capacity: input.capacity ?? null,
          status: input.status,
          isFree: input.isFree,
          priceAmount: input.priceAmount != null ? String(input.priceAmount) : null,
          priceCurrency: input.priceCurrency,
          tags: input.tags && input.tags.length > 0 ? input.tags : null,
          featuredImage,
        })
        .returning();

      return created;
    }),

  adminUpdate: adminProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        title: z.string().trim().min(2).max(255).optional(),
        description: z.string().trim().min(20).max(8000).optional(),
        shortDescription: z.string().trim().max(200).nullable().optional(),
        category: z.enum(eventCategoryEnum.enumValues).optional(),
        eventType: z.enum(eventTypeEnum.enumValues).optional(),
        startDate: z.string().datetime().optional(),
        endDate: z.string().datetime().optional(),
        venue: z.string().trim().max(500).nullable().optional(),
        city: z.string().trim().max(120).nullable().optional(),
        capacity: z.number().int().min(1).nullable().optional(),
        status: z.enum(eventStatusEnum.enumValues).optional(),
        isFree: z.boolean().optional(),
        priceAmount: z.number().min(0).nullable().optional(),
        priceCurrency: z.enum(['AED', 'USD', 'INR']).optional(),
        tags: z.array(z.string().trim().min(1).max(40)).max(20).nullable().optional(),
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
      const { id, coverImage, startDate, endDate, priceAmount, ...rest } = input;

      let featuredImage: string | undefined;
      let oldFeaturedImage: string | null = null;
      if (coverImage) {
        const [current] = await ctx.db.select({ featuredImage: events.featuredImage }).from(events).where(eq(events.id, id)).limit(1);
        oldFeaturedImage = current?.featuredImage ?? null;
        featuredImage = await uploadCoverImage(coverImage);
      }

      const [updated] = await ctx.db
        .update(events)
        .set({
          ...rest,
          ...(startDate ? { startDate: new Date(startDate) } : {}),
          ...(endDate ? { endDate: new Date(endDate) } : {}),
          ...(priceAmount !== undefined ? { priceAmount: priceAmount != null ? String(priceAmount) : null } : {}),
          ...(featuredImage ? { featuredImage } : {}),
          updatedAt: new Date(),
        })
        .where(eq(events.id, id))
        .returning();

      if (!updated) throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });
      // Best-effort — replacing a cover image shouldn't leave the old file
      // orphaned on disk (same reasoning as gallery.adminDelete, Phase 7).
      if (oldFeaturedImage) await deleteStoredFile(oldFeaturedImage);
      return updated;
    }),

  adminDelete: adminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [deleted] = await ctx.db
        .delete(events)
        .where(eq(events.id, input.id))
        .returning({ id: events.id, featuredImage: events.featuredImage });

      if (!deleted) throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });
      if (deleted.featuredImage) await deleteStoredFile(deleted.featuredImage);
      return { id: deleted.id };
    }),
});
