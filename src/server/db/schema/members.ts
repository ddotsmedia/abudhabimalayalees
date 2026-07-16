import { pgTable, uuid, varchar, text, timestamp, integer, boolean, jsonb } from 'drizzle-orm/pg-core';
import { user } from './auth';
import { membershipTypeEnum, membershipStatusEnum, uaeAreaEnum, profileVisibilityEnum } from './enums';
import type { VisibilityRules } from '@/lib/profile-visibility';

export const members = pgTable('members', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id').unique().references(() => user.id, { onDelete: 'set null' }),
  membershipId: varchar('membership_id', { length: 50 }).unique(),
  name: varchar('name', { length: 255 }).notNull(),
  photo: text('photo'),
  email: varchar('email', { length: 255 }),
  phone: varchar('phone', { length: 30 }),
  whatsapp: varchar('whatsapp', { length: 30 }),
  occupation: text('occupation'),
  company: text('company'),
  uaeArea: uaeAreaEnum('uae_area'),
  keralaDistrict: varchar('kerala_district', { length: 50 }),
  membershipType: membershipTypeEnum('membership_type').notNull().default('general'),
  membershipStatus: membershipStatusEnum('membership_status').notNull().default('active'),
  joinedYear: integer('joined_year'),
  bio: text('bio'),
  socialLinks: jsonb('social_links'),
  isPubliclyVisible: boolean('is_publicly_visible').notNull().default(true),
  showOnDirectory: boolean('show_on_directory').notNull().default(true),
  // Registration Phase 1.5 — profile-level privacy tier (defaults to
  // 'public', preserving today's behavior for every existing row) plus
  // optional per-field overrides. Both layer ON TOP of
  // showOnDirectory/isPubliclyVisible above, not a replacement for them —
  // see BLOCKERS.md.
  profileVisibility: profileVisibilityEnum('profile_visibility').notNull().default('public'),
  visibilityRules: jsonb('visibility_rules').$type<VisibilityRules>(),
  isFeatured: boolean('is_featured').notNull().default(false),
  // "Verified Seller" badge on this member's classifieds listings —
  // admin-toggled from /admin/classifieds (Classifieds Phase 1), not a
  // self-service field. See BLOCKERS.md.
  isVerified: boolean('is_verified').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});
