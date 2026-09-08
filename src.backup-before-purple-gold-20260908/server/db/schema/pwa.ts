import { pgTable, uuid, text, varchar, boolean, integer, timestamp, index } from 'drizzle-orm/pg-core';
import { user } from './auth';

// PWA & Rich Text Phase 3 — real, self-hosted Web Push (VAPID), not a
// third-party paid service. One row per browser subscription (the
// PushSubscription object's own `endpoint` is the natural unique key —
// a member can have several, one per device/browser they've enabled
// push on). `endpoint` is the real dedup target: re-subscribing the
// same browser (e.g. after clearing site data then re-granting) yields
// a new endpoint, which just becomes a second row — no attempt to
// detect "same physical device" beyond what the browser itself reports.
// `active` (not a hard delete) so `unsubscribe` leaves an audit trail,
// same "soft-delete, keep the row" posture as notifications.deletedAt.
export const pushSubscriptions = pgTable(
  'push_subscriptions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    endpoint: text('endpoint').notNull().unique(),
    // The Web Push API's own two-key subscription shape (P-256 ECDH
    // public key + auth secret), both base64url — stored as opaque
    // text exactly as the browser returns them, never parsed/decoded
    // server-side (only `web-push`'s own `sendNotification` call needs
    // them, as opaque strings it re-encodes itself).
    p256dhKey: text('p256dh_key').notNull(),
    authKey: text('auth_key').notNull(),
    userAgent: varchar('user_agent', { length: 500 }),
    active: boolean('active').notNull().default(true),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    lastUsedAt: timestamp('last_used_at'),
  },
  (table) => [
    // sendNotification's own "every active subscription for this
    // member" fan-out query.
    index('push_subscriptions_user_id_active_idx').on(table.userId, table.active),
  ]
);

// PWA & Rich Text Phase 3 admin stats — real client-fired `appinstalled`/
// `beforeinstallprompt` events, nothing fabricated. `outcome` only
// applies to the `beforeinstallprompt` prompt's own `userChoice`
// ('accepted'/'dismissed'); null for a plain `appinstalled` fire (some
// browsers fire `appinstalled` without the app ever having shown a
// custom install prompt, e.g. an OS-level "add to home screen").
// Anonymous, unpruned log — same posture as `web_vitals_log`/
// `search_query_log`: this app's own real traffic is consistently
// near-zero per every prior phase's own verification, so no pruning
// job is warranted yet.
export const pwaInstallEvents = pgTable(
  'pwa_install_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    eventType: varchar('event_type', { length: 30 }).notNull(),
    outcome: varchar('outcome', { length: 20 }),
    userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
    path: text('path'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [index('pwa_install_events_event_type_created_at_idx').on(table.eventType, table.createdAt)]
);

// PWA & Rich Text Phase 3 admin stats — real `navigator.onLine`
// transition tracking from the client, reported once per session
// (on the `offline` -> `online` round trip, or on unload while still
// offline) rather than a continuous heartbeat, to keep this a genuinely
// light-weight log, not a presence-tracking system (that already exists
// separately — Animations & Real-time Phase 1's `presence.heartbeat`).
export const pwaOfflineSessions = pgTable(
  'pwa_offline_sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
    path: text('path'),
    offlineDurationMs: integer('offline_duration_ms'),
    hadQueuedSubmission: boolean('had_queued_submission').notNull().default(false),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [index('pwa_offline_sessions_created_at_idx').on(table.createdAt)]
);
