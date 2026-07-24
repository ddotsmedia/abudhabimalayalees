import { pgTable, text, timestamp, boolean, integer, index } from 'drizzle-orm/pg-core';
import { userRoleEnum } from './enums';

// Better Auth core tables — field names/shapes follow Better Auth's Drizzle
// adapter conventions exactly (text ids, camelCase-to-snake_case columns).
// See: https://www.better-auth.com/docs/adapters/drizzle
//
// `role` is a custom additional field (Phase 2b) — declared here as an
// additive column and wired into Better Auth via `user.additionalFields`
// in src/lib/auth.ts so it round-trips through signUp/session/etc.
// `phoneNumber`/`phoneNumberVerified` (Registration Phase 1.3) are the
// `phone-number` plugin's own schema fields — same pattern, added here as
// additive columns rather than a separate table. See BLOCKERS.md #107.
// `twoFactorEnabled` (Registration Phase 1.4) is the `two-factor` plugin's
// own field, same pattern again — see BLOCKERS.md #108.
// `emailNotifications` (Registration Phase 8.5) is a plain app-level
// preference, not a Better Auth plugin field — same additive-column
// pattern regardless, defaulting `true` so every existing row keeps
// today's behavior (all campaign emails allowed) until someone
// unsubscribes.

export const user = pgTable(
  'user',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    email: text('email').notNull().unique(),
    emailVerified: boolean('email_verified').notNull().default(false),
    image: text('image'),
    role: userRoleEnum('role').notNull().default('member'),
    phoneNumber: text('phone_number').unique(),
    phoneNumberVerified: boolean('phone_number_verified').notNull().default(false),
    twoFactorEnabled: boolean('two_factor_enabled').notNull().default(false),
    emailNotifications: boolean('email_notifications').notNull().default(true),
    // Profile Enhancement Phase 1.5 — plain app-level tracking column,
    // not a Better Auth plugin field (same category as
    // `emailNotifications` above). Nothing populated this before this
    // phase — no session-create hook existed anywhere in this app
    // until now (see the new `databaseHooks.session.create.after` in
    // src/lib/auth.ts). Null for every account that hasn't signed in
    // since this shipped, including every pre-existing row.
    lastLoginAt: timestamp('last_login_at'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    // Optimization Phase 1 — task 3 literally asked for an index on
    // "members(role, ...)", but `role` has never lived on `members`;
    // it's this table's own field (Registration Phase 2b). Indexed here
    // instead, since this is the column real queries actually filter on
    // (e.g. fraud-detection.ts's admin-notification lookup,
    // `eq(user.role, 'admin')`). See BLOCKERS.md.
    index('user_role_idx').on(table.role),
  ]
);

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expires_at').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
});

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at'),
  refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// `two-factor` plugin's own table (Registration Phase 1.4, model id
// "twoFactor" — mapped here to a real `two_factor` table name, same
// camelCase-key/snake_case-column convention as every table above).
// `secret` and `backupCodes` are both symmetrically encrypted by the
// plugin itself (via BETTER_AUTH_SECRET) before they ever reach this
// table — `backupCodes` is one opaque encrypted string, not a real array,
// since an array column would mean storing the codes unencrypted. See
// BLOCKERS.md #108.
export const twoFactor = pgTable('two_factor', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  secret: text('secret').notNull(),
  backupCodes: text('backup_codes').notNull(),
  verified: boolean('verified').notNull().default(true),
  failedVerificationCount: integer('failed_verification_count').default(0),
  lockedUntil: timestamp('locked_until'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});
