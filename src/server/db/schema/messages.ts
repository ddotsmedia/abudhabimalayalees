import { pgTable, uuid, text, boolean, timestamp, unique } from 'drizzle-orm/pg-core';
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
  },
  (table) => [unique('conversations_listing_buyer_unique').on(table.listingId, table.buyerId)]
);

export const messages = pgTable('messages', {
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
});
