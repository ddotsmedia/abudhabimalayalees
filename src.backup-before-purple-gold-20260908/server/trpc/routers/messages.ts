import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { and, count, desc, eq, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { db as dbInstance } from '@/server/db';
import { createTRPCRouter, protectedProcedure } from '@/server/trpc/trpc';
import { classifieds, conversations, messages, user, members } from '@/server/db/schema';
import { checkRateLimit, formatRetryAfter } from '@/lib/rate-limit';
import { checkConnectionsAchievements } from '@/lib/achievements';

const CONVERSATIONS_PAGE_SIZE = 20;
const MESSAGES_PAGE_SIZE = 30;
// Generous for a real back-and-forth conversation while still
// meaningfully throttling a spam script — same reasoning as
// classifieds.create's own CREATE_LIMIT, just a higher ceiling since a
// real conversation naturally sends more messages than listings posted.
const SEND_LIMIT = 30;
const SEND_WINDOW_SECONDS = 60 * 60;

const buyerUser = alias(user, 'buyer_user');
const sellerUser = alias(user, 'seller_user');

// Same "404, not 403" posture as classifieds.getById's owner check — a
// non-participant shouldn't be able to distinguish "this conversation
// doesn't exist" from "it exists but isn't yours."
async function assertParticipant(db: typeof dbInstance, conversationId: string, userId: string) {
  const [convo] = await db.select().from(conversations).where(eq(conversations.id, conversationId)).limit(1);
  if (!convo || (convo.buyerId !== userId && convo.sellerId !== userId)) {
    throw new TRPCError({ code: 'NOT_FOUND', message: 'Conversation not found' });
  }
  return convo;
}

export const messagesRouter = createTRPCRouter({
  // Unbriefed but necessary: the "Message Seller" modal needs to know,
  // *before* the buyer types anything, whether a conversation with this
  // seller about this listing already exists (to show prior history)
  // without side-effecting one into existence just by opening the
  // modal — sendMessage's own auto-create only fires on an actual send.
  // Scoped to `ctx.userId` as buyer, so this can never be used to probe
  // whether some other buyer has messaged this listing.
  getConversationForListing: protectedProcedure
    .input(z.object({ listingId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [convo] = await ctx.db
        .select({ id: conversations.id })
        .from(conversations)
        .where(and(eq(conversations.listingId, input.listingId), eq(conversations.buyerId, ctx.userId)))
        .limit(1);
      return convo ?? null;
    }),

  // Task 2/5's "creates/finds conversation" + "auto-create on first
  // message" — takes either an existing `conversationId` (any
  // participant replying) or a `listingId` (only meaningful for a
  // buyer: the seller can't "start" a conversation via listingId alone,
  // since one listing can have many distinct buyer conversations).
  sendMessage: protectedProcedure
    .input(
      z
        .object({
          conversationId: z.string().uuid().optional(),
          listingId: z.string().uuid().optional(),
          content: z.string().trim().min(1).max(2000),
        })
        .refine((v) => !!v.conversationId || !!v.listingId, { message: 'A conversation or listing is required.' })
    )
    .mutation(async ({ ctx, input }) => {
      const rateLimit = await checkRateLimit(`messages:send:user:${ctx.userId}`, SEND_LIMIT, SEND_WINDOW_SECONDS);
      if (!rateLimit.allowed) {
        throw new TRPCError({
          code: 'TOO_MANY_REQUESTS',
          message: `Too many messages. Try again in ${formatRetryAfter(rateLimit.retryAfterSeconds)}.`,
        });
      }

      let conversation: typeof conversations.$inferSelect;
      if (input.conversationId) {
        conversation = await assertParticipant(ctx.db, input.conversationId, ctx.userId);
      } else {
        const [listing] = await ctx.db
          .select({ id: classifieds.id, posterId: classifieds.posterId })
          .from(classifieds)
          .where(eq(classifieds.id, input.listingId!))
          .limit(1);
        if (!listing) throw new TRPCError({ code: 'NOT_FOUND', message: 'Listing not found' });
        if (listing.posterId === ctx.userId) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: "You can't message yourself about your own listing." });
        }

        const [existing] = await ctx.db
          .select()
          .from(conversations)
          .where(and(eq(conversations.listingId, listing.id), eq(conversations.buyerId, ctx.userId)))
          .limit(1);
        if (existing) {
          conversation = existing;
        } else {
          conversation = (
            await ctx.db
              .insert(conversations)
              .values({ listingId: listing.id, buyerId: ctx.userId, sellerId: listing.posterId })
              .returning()
          )[0];

          // Engagement Phase 5, re-prompted — "connections" substitution
          // (see achievements.ts's own comment): a genuinely NEW
          // conversation is this app's closest real proxy for "made a
          // connection," for both participants.
          const [buyerMember, sellerMember] = await Promise.all([
            ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, ctx.userId)).limit(1),
            ctx.db.select({ id: members.id }).from(members).where(eq(members.userId, listing.posterId)).limit(1),
          ]);
          if (buyerMember[0]) await checkConnectionsAchievements(ctx.db, buyerMember[0].id);
          if (sellerMember[0]) await checkConnectionsAchievements(ctx.db, sellerMember[0].id);
        }
      }

      const receiverId = conversation.buyerId === ctx.userId ? conversation.sellerId : conversation.buyerId;
      const [message] = await ctx.db
        .insert(messages)
        .values({ conversationId: conversation.id, senderId: ctx.userId, receiverId, content: input.content })
        .returning();
      await ctx.db.update(conversations).set({ lastMessageAt: new Date() }).where(eq(conversations.id, conversation.id));

      return { message, conversationId: conversation.id };
    }),

  // Task 2's "paginated list of active conversations for user" —
  // "active" reads as "not deleted" here (there's no separate archive/
  // close-conversation concept in this brief), so every conversation
  // the caller is a participant in qualifies. Unread counts are fetched
  // as a second grouped query and merged in JS rather than a correlated
  // subquery per row — same "two-step JS merge" pattern this router's
  // sibling (seller-performance.ts's repeatBuyerCount) already
  // established for this codebase.
  getConversations: protectedProcedure
    .input(z.object({ page: z.number().int().min(1).default(1) }))
    .query(async ({ ctx, input }) => {
      const where = or(eq(conversations.buyerId, ctx.userId), eq(conversations.sellerId, ctx.userId))!;

      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select({
            id: conversations.id,
            listingId: conversations.listingId,
            listingTitle: classifieds.title,
            listingStatus: classifieds.status,
            listingPhoto: sql<string | null>`${classifieds.photoUrls}[1]`,
            buyerId: conversations.buyerId,
            sellerId: conversations.sellerId,
            buyerName: buyerUser.name,
            sellerName: sellerUser.name,
            lastMessageAt: conversations.lastMessageAt,
          })
          .from(conversations)
          .innerJoin(classifieds, eq(classifieds.id, conversations.listingId))
          .innerJoin(buyerUser, eq(buyerUser.id, conversations.buyerId))
          .innerJoin(sellerUser, eq(sellerUser.id, conversations.sellerId))
          .where(where)
          .orderBy(desc(conversations.lastMessageAt))
          .limit(CONVERSATIONS_PAGE_SIZE)
          .offset((input.page - 1) * CONVERSATIONS_PAGE_SIZE),
        ctx.db.select({ total: count() }).from(conversations).where(where),
      ]);

      const conversationIds = rows.map((r) => r.id);
      const unreadRows = conversationIds.length
        ? await ctx.db
            .select({ conversationId: messages.conversationId, unread: count() })
            .from(messages)
            .where(and(eq(messages.receiverId, ctx.userId), eq(messages.isRead, false)))
            .groupBy(messages.conversationId)
        : [];
      const unreadByConversation = new Map(unreadRows.map((r) => [r.conversationId, r.unread]));

      const total = totalRows[0]?.total ?? 0;
      return {
        items: rows.map((row) => ({
          id: row.id,
          listingId: row.listingId,
          listingTitle: row.listingTitle,
          listingStatus: row.listingStatus,
          listingPhoto: row.listingPhoto,
          isBuyer: row.buyerId === ctx.userId,
          otherPartyId: row.buyerId === ctx.userId ? row.sellerId : row.buyerId,
          otherPartyName: row.buyerId === ctx.userId ? row.sellerName : row.buyerName,
          lastMessageAt: row.lastMessageAt,
          unreadCount: unreadByConversation.get(row.id) ?? 0,
        })),
        page: input.page,
        pageSize: CONVERSATIONS_PAGE_SIZE,
        total,
        totalPages: Math.max(1, Math.ceil(total / CONVERSATIONS_PAGE_SIZE)),
      };
    }),

  // Task 2's "paginated messages ... scoped to participants only." Page
  // 1 is the most recent MESSAGES_PAGE_SIZE messages (what a chat should
  // open showing), each page reversed back to oldest-first so a single
  // page reads top-to-bottom in natural order; page 2+ is the next
  // older batch — real pagination, not an unbounded "load everything."
  getMessages: protectedProcedure
    .input(z.object({ conversationId: z.string().uuid(), page: z.number().int().min(1).default(1) }))
    .query(async ({ ctx, input }) => {
      await assertParticipant(ctx.db, input.conversationId, ctx.userId);

      const [rows, totalRows] = await Promise.all([
        ctx.db
          .select()
          .from(messages)
          .where(eq(messages.conversationId, input.conversationId))
          .orderBy(desc(messages.createdAt))
          .limit(MESSAGES_PAGE_SIZE)
          .offset((input.page - 1) * MESSAGES_PAGE_SIZE),
        ctx.db.select({ total: count() }).from(messages).where(eq(messages.conversationId, input.conversationId)),
      ]);

      const total = totalRows[0]?.total ?? 0;
      return {
        items: rows.reverse(),
        page: input.page,
        totalPages: Math.max(1, Math.ceil(total / MESSAGES_PAGE_SIZE)),
        total,
      };
    }),

  markAsRead: protectedProcedure
    .input(z.object({ conversationId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await assertParticipant(ctx.db, input.conversationId, ctx.userId);
      await ctx.db
        .update(messages)
        .set({ isRead: true })
        .where(and(eq(messages.conversationId, input.conversationId), eq(messages.receiverId, ctx.userId), eq(messages.isRead, false)));
      return { ok: true };
    }),

  // Animations & Real-time Phase 1 — typing indicator. Called on
  // keystroke, throttled client-side to roughly once per 1.5s (well
  // under the 3s TTL, so an actively-typing user's flag never lapses
  // mid-sentence). A plain DB column with a short TTL
  // (`typingUntil`), not Redis or a socket event — see the schema
  // comment on `conversations.typingUntil` for why. Silently a no-op if
  // this participant already holds the flag (still just an UPDATE),
  // there's no meaningful race to guard against for a 2-party thread.
  setTyping: protectedProcedure
    .input(z.object({ conversationId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await assertParticipant(ctx.db, input.conversationId, ctx.userId);
      await ctx.db
        .update(conversations)
        .set({ typingUserId: ctx.userId, typingUntil: new Date(Date.now() + 3000) })
        .where(eq(conversations.id, input.conversationId));
      return { ok: true };
    }),

  // Polled by the OTHER participant at the same 2000ms cadence
  // `getMessages` already uses (see conversation-thread.tsx) — never
  // reports the caller's own typing state back to themselves.
  getTypingStatus: protectedProcedure
    .input(z.object({ conversationId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const convo = await assertParticipant(ctx.db, input.conversationId, ctx.userId);
      const isTyping = !!(convo.typingUserId && convo.typingUserId !== ctx.userId && convo.typingUntil && convo.typingUntil.getTime() > Date.now());
      return { isTyping };
    }),
});
