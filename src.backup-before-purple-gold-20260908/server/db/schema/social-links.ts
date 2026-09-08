import { pgTable, uuid, text, timestamp, check, uniqueIndex } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { members } from './members';
import { businesses } from './businesses';
import { socialPlatformEnum } from './enums';

// Registration Phase 6.4 — one row per (target, platform). Same
// exactly-one-target CHECK + partial-unique-index shape as
// verification_badges (Phase 4.1) and document_vault (Phase 4.4). The
// per-target partial unique index on `platform` means a profile can only
// ever have one link per platform — `addSocialLink` upserts on it rather
// than erroring on a duplicate, so re-adding the same platform edits the
// existing link instead of needing a separate "edit" endpoint.
//
// Note: `members.socialLinks` (a jsonb column from the Phase 0 scaffold)
// already exists but was never wired to any mutation or UI — left
// untouched (additive-only) rather than repurposed; this normalized
// table is the real implementation. See BLOCKERS.md.
export const socialLinks = pgTable(
  'social_links',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberId: uuid('member_id').references(() => members.id, { onDelete: 'cascade' }),
    businessId: uuid('business_id').references(() => businesses.id, { onDelete: 'cascade' }),
    platform: socialPlatformEnum('platform').notNull(),
    profileUrl: text('profile_url').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    check(
      'social_links_exactly_one_target',
      sql`((${table.memberId} IS NOT NULL)::int + (${table.businessId} IS NOT NULL)::int) = 1`
    ),
    uniqueIndex('social_links_member_platform_unique').on(table.memberId, table.platform).where(sql`${table.memberId} IS NOT NULL`),
    uniqueIndex('social_links_business_platform_unique').on(table.businessId, table.platform).where(sql`${table.businessId} IS NOT NULL`),
  ]
);
