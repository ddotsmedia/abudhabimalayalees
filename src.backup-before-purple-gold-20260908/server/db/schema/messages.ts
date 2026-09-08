import { pgTable, uuid, text, boolean, timestamp, unique, index } from 'drizzle-orm/pg-core';
import { user } from './auth';
import { classifieds } from './classifieds';

// Classifieds Phase 9.1 — in-app buyer/seller messaging, the first real
// messaging system anywhere in this app (every prior phase that needed
// one — Registration Phase 8.x's response-time scoring, this same
// project's own seller-performance work — disclosed its absence as a
// gap rather than building one; see BLOCKERS.md). One conversation per
// (listing, buyer) pair — `sellerId` is denormalized from the listing's
// own `posterId` at creation time rather than looked up through a join
// on every message, since there's no listing-ownership-transfer feature
// anywhere in this app for it to ever drift out of sync.
export const conversations = pgTable(
  'conversations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    listingId: uuid('listing_id')
      .notNull()
      .references(() => classifieds.id, { onDelete: 'cascade' }),
    buyerId: text('buyer_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    sellerId: text('seller_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    // Denormalized off `messages.createdAt` (updated on every send) so
    // the conversation list can sort/paginate without an aggregate join
    // against `messages` on every load.
    lastMessageAt: timestamp('last_message_at').notNull().defaultNow(),
    // Animations & Real-time Phase 1 — typing indicator. A plain DB
    // column with a short TTL check (`typingUntil > now()`), not Redis —
    // same "TTL via timestamp compare" pattern already used by
    // `notification_preferences`' quiet hours and `two_factor.
    // lockedUntil`. Only one active typer tracked at a time (fine for a
    // 2-party thread; the rare simultaneous-typing case just shows
    // whichever side typed most recently, not a real correctness issue).
    // Set on every keystroke (throttled client-side to ~1.5s) with a 3s
    // TTL, read by the other participant on the same poll cadence the
    // thread already uses. See BLOCKERS.md #244.
    typingUserId: text('typing_user_id').references(() => user.id, { onDelete: 'set null' }),
    typingUntil: timestamp('typing_until'),
  },
  (table) => [
    unique('conversations_listing_buyer_unique').on(table.listingId, table.buyerId),
    // Optimization Phase 1 — unbriefed but directly relevant:
    // `getConversations` looks up `or(eq(buyerId, ctx.userId),
    // eq(sellerId, ctx.userId))` on every dashboard/messages-tab load —
    // separate indexes let Postgres bitmap-OR them, which a single
    // composite couldn't do as cleanly since either column alone needs
    // to be searchable. See BLOCKERS.md.
    index('conversations_buyer_id_idx').on(table.buyerId),
    index('conversations_seller_id_idx').on(table.sellerId),
  ]
);

export const messages = pgTable(
  'messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => conversations.id, { onDelete: 'cascade' }),
    senderId: text('sender_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    receiverId: text('receiver_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    content: text('content').notNull(),
    isRead: boolean('is_read').notNull().default(false),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    // Optimization Phase 1 — task 3's own literal "messages(conversation_id,
    // created_at)": `getMessages` always filters by conversationId AND
    // orders by createdAt together, so a composite (not two separate
    // indexes) matches that exact access pattern.
    index('messages_conversation_id_created_at_idx').on(table.conversationId, table.createdAt),
    // Unbriefed but directly relevant: `getConversations`' unread-count
    // subquery filters receiverId + isRead=false together on every load.
    index('messages_receiver_id_is_read_idx').on(table.receiverId, table.isRead),
  ]
);
