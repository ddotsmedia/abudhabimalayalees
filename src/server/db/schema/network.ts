import { boolean, index, jsonb, pgTable, primaryKey, text, timestamp, unique, uuid, varchar } from 'drizzle-orm/pg-core';
import { user } from './auth';

/** Edits of an approved profile that wait for an admin. Members keep seeing the approved values meanwhile. */
export type ProfileChanges = Partial<Record<'displayName' | 'jobTitle' | 'skills' | 'about' | 'work' | 'education' | 'photo', string>>;

// Professional Network. A member opts in; only approved members with a shown profile can see the others.
export const networkProfiles = pgTable(
  'network_profiles',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id').notNull().unique().references(() => user.id, { onDelete: 'cascade' }),
    displayName: varchar('display_name', { length: 80 }).notNull(),
    jobTitle: varchar('job_title', { length: 100 }).notNull(),
    industry: varchar('industry', { length: 40 }).notNull(),
    area: varchar('area', { length: 40 }).notNull(),
    skills: varchar('skills', { length: 300 }).notNull().default(''),
    experience: varchar('experience', { length: 20 }).notNull(),
    about: varchar('about', { length: 600 }).notNull().default(''),
    work: varchar('work', { length: 800 }).notNull().default(''),
    education: varchar('education', { length: 300 }).notNull().default(''),
    languages: text('languages').array().notNull().default([]),
    district: varchar('district', { length: 30 }).notNull().default(''),
    /** Shown only to a member whose connect request was accepted, or who accepted this member's. */
    whatsapp: varchar('whatsapp', { length: 16 }).unique(),
    /** Private storage reference. Served only through /api/network/photo. */
    photo: varchar('photo', { length: 120 }),
    lookingForWork: boolean('looking_for_work').notNull().default(false),
    hiring: boolean('hiring').notNull().default(false),
    helpCv: boolean('help_cv').notNull().default(false),
    helpMentoring: boolean('help_mentoring').notNull().default(false),
    helpCareer: boolean('help_career').notNull().default(false),
    helpInterview: boolean('help_interview').notNull().default(false),
    helpReferral: boolean('help_referral').notNull().default(false),
    helpBusiness: boolean('help_business').notNull().default(false),
    helpNewcomer: boolean('help_newcomer').notNull().default(false),
    helpVisa: boolean('help_visa').notNull().default(false),
    visible: boolean('visible').notNull().default(false),
    /** 'pending' | 'approved' | 'rejected' */
    status: varchar('status', { length: 10 }).notNull().default('pending'),
    note: varchar('note', { length: 400 }),
    changes: jsonb('changes').$type<ProfileChanges>(),
    /** Set on approval and kept through later edits, so editing does not lock a member out. Cleared on rejection. */
    approvedAt: timestamp('approved_at'),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (t) => [index('network_profiles_status_idx').on(t.status, t.updatedAt)]
);

export const networkConnections = pgTable(
  'network_connections',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    fromUserId: text('from_user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    toUserId: text('to_user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    /** 'pending' | 'accepted' | 'declined' */
    status: varchar('status', { length: 10 }).notNull().default('pending'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [unique('network_connections_pair').on(t.fromUserId, t.toUserId), index('network_connections_to_idx').on(t.toUserId)]
);

export const networkSaves = pgTable(
  'network_saves',
  {
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    profileId: uuid('profile_id').notNull().references(() => networkProfiles.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.userId, t.profileId] })]
);

export const networkReports = pgTable(
  'network_reports',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    profileId: uuid('profile_id').notNull().references(() => networkProfiles.id, { onDelete: 'cascade' }),
    reporterId: text('reporter_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    reason: varchar('reason', { length: 300 }).notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [unique('network_reports_once').on(t.profileId, t.reporterId)]
);
