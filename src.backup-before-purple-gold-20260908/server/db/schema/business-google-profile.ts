import { pgTable, uuid, text, timestamp, unique } from 'drizzle-orm/pg-core';
import { businesses } from './businesses';
import { gmbSyncStatusEnum } from './enums';

// SEO Phase 4.2 -- Google Business Profile (formerly "Google My
// Business") connection, one row per business.
//
// THE CENTRAL RECONCILIATION FOR THIS TABLE (see BLOCKERS.md for the
// full writeup): Google's real Business Profile API is NOT a
// self-service API -- unlike Google Places (Registration Phase 7.2,
// `GOOGLE_PLACES_API_KEY`) or this app's existing Google **login**
// OAuth (Better Auth's own `account` table, a completely different
// scope/flow), Google requires an explicit manual access-request/
// approval process on Google's side before any app can call this API
// at all. This app does not have that access, and there is no way to
// obtain it from within a coding sandbox -- it requires a real business
// justification submitted to Google and human review. So this table,
// and every procedure that reads/writes it, is built genuinely correct
// and ready to work the moment a human (a) gets that access granted by
// Google and (b) sets GOOGLE_BUSINESS_PROFILE_ENABLED=true -- but
// `syncStatus` is 'not_connected' for every real row in every
// environment right now, by construction, not by bug.
//
// Deliberately NOT reusing Better Auth's own `account` table (which
// already has accessToken/refreshToken/scope columns) -- that table is
// **user-scoped** (one row per user-per-login-provider, keyed to
// Better Auth's own login-session lifecycle), while a GMB connection is
// a **business**-scoped concept: one user can own multiple businesses
// (see businesses.ts's own "a member can own more than one business"
// precedent), each with its own separate real-world Google Business
// Profile listing needing its own separate OAuth grant. Repurposing
// Better Auth's internal table for a domain concept it wasn't designed
// to model would be a correctness bug waiting to happen the first time
// an owner connects a second business.
//
// `accessToken`/`refreshToken` are stored as vault-encrypted ciphertext
// via src/lib/vault-encryption.ts's existing AES-256-GCM helper (same
// reuse-don't-reinvent posture as document-vault.ts) -- these would be
// real, sensitive OAuth bearer tokens capable of managing a business's
// live Google listing if this were ever actually connected, so they get
// the same at-rest protection as Registration Phase 4.4's document
// vault, not left as plaintext the way this table's own `gmbLocationId`
// (a public-ish identifier, not a secret) is. `encryptionKeyId` mirrors
// document_vault's own column for the same key-rotation-bookkeeping
// reason. All three (and `tokenExpiresAt`) are nullable -- every row
// starts, and in practice stays, in the `not_connected` state with none
// of these set.
export const businessGoogleProfile = pgTable(
  'business_google_profile',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    // One GMB connection per business -- a real-world Google Business
    // Profile listing belongs to exactly one directory business here,
    // and re-connecting replaces this same row rather than accumulating
    // duplicates (see connectGoogleMyBusiness's own upsert-by-businessId
    // behavior in businesses.ts).
    businessId: uuid('business_id').notNull().references(() => businesses.id, { onDelete: 'cascade' }),
    // The real GMB location identifier (Google's own
    // `accounts/{account}/locations/{location}` resource name), only
    // ever populated once a real OAuth handshake actually completes
    // against Google's live API -- null for every row today.
    gmbLocationId: text('gmb_location_id'),
    accessTokenCiphertext: text('access_token_ciphertext'),
    refreshTokenCiphertext: text('refresh_token_ciphertext'),
    // Which vault-encryption key version encrypted the two token
    // columns above -- same key-rotation bookkeeping as
    // document_vault.encryptionKeyId. Null exactly when both token
    // columns are also null.
    encryptionKeyId: text('encryption_key_id'),
    tokenExpiresAt: timestamp('token_expires_at'),
    connectedAt: timestamp('connected_at'),
    lastSyncedAt: timestamp('last_synced_at'),
    syncStatus: gmbSyncStatusEnum('sync_status').notNull().default('not_connected'),
    // Set only on a 'sync_failed' transition -- a short, human-readable
    // reason (e.g. "token expired", "not_configured"), cleared back to
    // null the next time a sync actually succeeds. Not a full error log
    // (this table isn't an audit trail) -- just enough for the
    // integrations page to show why the last sync didn't go through.
    lastSyncError: text('last_sync_error'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [unique('business_google_profile_business_id_unique').on(table.businessId)]
);
