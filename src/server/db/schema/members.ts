import { pgTable, uuid, varchar, text, timestamp, integer, boolean, jsonb, check, index } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { user } from './auth';
import { membershipTypeEnum, membershipStatusEnum, uaeAreaEnum, profileVisibilityEnum, careerLevelEnum, professionalRoleEnum, freelanceServiceTypeEnum, relocationPreferenceEnum, noticePeriodEnum } from './enums';
import { professions } from './professions';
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
  // PWA & Rich Text Phase 3 — sanitized rich-text HTML from the new
  // shared RichTextEditor, additive alongside `bio` (kept as the
  // HTML-stripped plain-text mirror — `buildPersonSchema`
  // (src/lib/schema.ts) reads `bio` as its `summary` input directly
  // for JSON-LD, which must stay plain text, so it needs no changes).
  bioHtml: text('bio_html'),
  // Profile Enhancement Phase 1.4 — plain free-text fields, not a
  // multi-entry work-history/education-history system (no such concept
  // exists anywhere else in this schema, and building one would be a
  // far bigger feature than a single "profile strength" scoring input
  // warrants). "3+ skills"/"2+ social links" already reuse real
  // multi-entry tables elsewhere; these two are deliberately just a
  // presence check on a single field, same granularity as `bio`. See
  // BLOCKERS.md.
  education: text('education'),
  experience: text('experience'),
  // Profile Enhancement Phase 2.1 — task 1's own literal 2 columns plus
  // an unbriefed-but-necessary 3rd: task 4's "auto-generate thumbnail"
  // needs somewhere real to store the poster image, same "brief
  // presupposes a field that has to be added" pattern as every prior
  // video-upload phase's own thumbnail column
  // (businesses.videoThumbnailUrl). No transcoding happens on upload
  // (see BLOCKERS.md) — the stored file is exactly what the member
  // uploaded, MP4 or WebM as-is.
  videoIntroUrl: text('video_intro_url'),
  videoIntroDurationSeconds: integer('video_intro_duration_seconds'),
  videoIntroThumbnailUrl: text('video_intro_thumbnail_url'),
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
  // Registration Phase 2.1 — /complete-profile onboarding fields, plus the
  // completeness score they (along with the pre-existing photo/uaeArea
  // above) feed into. See src/lib/profile-completeness.ts for the scoring
  // function and BLOCKERS.md for why it currently caps at 85, not 100.
  careerLevel: careerLevelEnum('career_level'),
  professionalSummary: text('professional_summary'),
  lookingFor: text('looking_for'),
  interestsAreas: text('interests_areas'),
  profileCompletenessScore: integer('profile_completeness_score').notNull().default(0),
  // Registration Phase 2.3 — required alongside a new photo uploaded via
  // /complete-profile's crop modal (see updateCompleteProfile), nullable
  // here because it's additive: every photo uploaded before this phase
  // (via /profile's plain uploader, untouched by this phase) has none.
  // Display falls back to the member's name when null — see BLOCKERS.md.
  photoAltText: text('photo_alt_text'),
  // Registration Phase 2.4 — custom profile URL (/[handle]). Zod
  // validates the format at the tRPC boundary; the CHECK constraint
  // backstops it in the DB, same "double coverage" pattern as
  // classified_ratings' 1-5 rating range — a CHECK over a nullable
  // column only ever evaluates on non-null values in Postgres, so this
  // doesn't reject the (very common, pre-Phase-2.4) NULL rows.
  profileHandle: varchar('profile_handle', { length: 20 }).unique(),
  // Registration Phase 6.2 — hero banner shown above the profile on
  // /directory/[id]. Nullable/additive; falls back to a gold-gradient
  // placeholder (src/components/directory/cover-banner.tsx) when unset,
  // same "null means use the fallback" shape as `photo`. Attribution is
  // only ever set together with a new cover upload (profile.
  // uploadCoverImage) — there's no separate "edit credit text only"
  // endpoint, see BLOCKERS.md.
  coverImageUrl: text('cover_image_url'),
  coverImageAttribution: text('cover_image_attribution'),
  // Registration Phase 7.4 — feeds discovery.getPopularProfiles'
  // "most-viewed" sort. `businesses.views` (Phase 4) already had an
  // identical column that was never actually incremented anywhere in
  // this codebase — checked before adding this, since duplicating a
  // dead pattern would be pointless. Both `members.getById` and
  // `businesses.getById` now increment on read; see BLOCKERS.md.
  views: integer('views').notNull().default(0),
  // Advanced Security Phase 4.1 — 0-4 identity-verification depth (see
  // src/lib/member-verification-level.ts for exactly how each level is
  // earned). Distinct from the pre-existing `isVerified` boolean above,
  // which is the unrelated admin-toggled "Verified Seller" classifieds
  // flag (Classifieds Phase 1), not a rename of it.
  verificationLevel: integer('verification_level').notNull().default(0),
  // Advanced Professional Registration Form — Step 1's role selection.
  // `occupation` above already serves as the free-text "headline" the
  // task also asks for (both describe "what this member does/is" and
  // this schema had no prior distinct "headline" concept — see
  // BLOCKERS.md); no separate `professionalHeadline` column was added.
  professionalRole: professionalRoleEnum('professional_role'),
  freelanceServiceType: freelanceServiceTypeEnum('freelance_service_type'),
  // Dynamic Profession/Role Management — optional, additive pick from
  // the new admin-managed `professions` catalog (filtered by category
  // matching this member's own `professionalRole` at the UI layer, see
  // role-selection-step.tsx). Distinct from `professionalRole` itself
  // (see that enum's own comment in enums.ts) — this is "which specific
  // profession within my role," not the role/account-type. `set null`
  // on delete: a soft-deleted or hard-removed profession must not take
  // a member's row down with it.
  professionId: uuid('profession_id').references(() => professions.id, { onDelete: 'set null' }),
  relocationPreference: relocationPreferenceEnum('relocation_preference'),
  // Step 2/resume import. The extracted structured data itself is never
  // persisted server-side beyond what the member confirms into real
  // columns (occupation/skills/etc, same "generate, don't auto-apply"
  // contract as profile.generateProfileSummary) — only the uploaded file
  // itself and when it was last parsed.
  resumeUrl: text('resume_url'),
  resumeParsedAt: timestamp('resume_parsed_at'),
  // Step 6 employment preferences. `employmentTypesInterested` validates
  // against the pre-existing `JOB_TYPE_VALUES` (jobs.ts's own posting-
  // side enum) at the Zod layer in members.updateCompleteProfile, same
  // "plain jsonb array, no dedicated Postgres enum" modeling choice
  // businesses.ts's own `amenities`/`supplierTypes` already established
  // — this is the job-*seeker* side of that same enum, not a posting.
  employmentTypesInterested: jsonb('employment_types_interested').$type<string[]>(),
  // Validated against JOB_CATEGORY_VALUES (src/lib/job-categories.ts) —
  // a small fixed checklist, not a real taxonomy table (same reasoning
  // as `businesses.amenities`'s own comment on why a fixed list beats a
  // new enum/junction table here).
  jobCategoriesInterested: jsonb('job_categories_interested').$type<string[]>(),
  // 'onsite' | 'hybrid' | 'remote' — task's own literal 3-value
  // checklist, validated at the Zod layer only (same posture as the two
  // jsonb columns above).
  workArrangementsInterested: jsonb('work_arrangements_interested').$type<string[]>(),
  salaryExpectationMin: integer('salary_expectation_min'),
  salaryExpectationMax: integer('salary_expectation_max'),
  salaryExpectationFlexible: boolean('salary_expectation_flexible').notNull().default(false),
  noticePeriod: noticePeriodEnum('notice_period'),
  // Task's own "Show in job matches"/"Receive job recommendations"
  // toggles collapsed into one boolean — same "single combined toggle,
  // no real behavioral difference" precedent updateOwnProfile's own
  // `showOnDirectory`/`isPubliclyVisible` comment already established
  // for this table, rather than two booleans nothing actually reads
  // differently.
  openToWork: boolean('open_to_work').notNull().default(true),
  // Wizard resume/draft-continuation. 1-6 while in progress; left at 6
  // (not cleared to null) once finished — a completed wizard has no
  // "step to resume from" left to track, and keeping the last real value
  // is simpler than introducing a second null-means-done state.
  registrationStep: integer('registration_step').notNull().default(1),
  // Simplified registration: professional | business_owner | housewife | student (nullable, additive)
  registrationType: varchar('registration_type', { length: 20 }),
  // Animations & Real-time Phase 1 — presence ("online now") signal.
  // Checked `session.updatedAt` (Better Auth's own table, auth.ts) first
  // as a reuse candidate: it only advances when a session is refreshed
  // near expiry (Better Auth's default `updateAge`), not on ordinary
  // request activity, so it can't answer "active in the last ~2
  // minutes." This column is written by a client heartbeat
  // (`presence.heartbeat`, polled every ~30s while a tab is open and
  // visible), not a per-request middleware touch — see BLOCKERS.md #244
  // for why the middleware-on-every-call option was rejected (write
  // amplification on every authenticated tRPC call, for a signal that
  // only ever needs ~30s freshness).
  lastActiveAt: timestamp('last_active_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => [
  check('members_profile_handle_format', sql`${table.profileHandle} ~ '^[a-z0-9_]{3,20}$'`),
  // Optimization Phase 1 — task 3's "members(role, area, career_level)".
  // `uaeArea` is genuinely filtered (`members.list`'s own `eq(members.
  // uaeArea, input.area)`). `careerLevel` isn't filtered by any current
  // SQL query (discovery.ts's matching is done in JS after fetching) —
  // indexed anyway per the task's literal ask, ready for whenever a
  // real `WHERE career_level = ...` query exists. See BLOCKERS.md for
  // why "role" became `user.role` instead (no such column here).
  index('members_uae_area_idx').on(table.uaeArea),
  index('members_career_level_idx').on(table.careerLevel),
  // SEO Phase 7.9 -- the brief's literal `members(profile_visibility)`
  // (or the later, more specific `members(profile_visibility,
  // updated_at)` ask) matches neither this schema's real gating shape
  // nor its real sort. Every directory/search read (`members.list`,
  // `.search`, `discovery.ts`'s `publicMemberWhere`) filters
  // `showOnDirectory = true AND isPubliclyVisible = true` unconditionally
  // first, then ORs across `profileVisibility` tiers -- and sorts by
  // `isFeatured, name`, never `updatedAt`. This 3-column composite
  // matches the real always-applied gate (leftmost two columns still
  // serve the two-boolean-only case via prefix match; `profileVisibility`
  // trailing lets an equality lookup on any one tier be satisfied by the
  // same index too).
  index('members_directory_visibility_idx').on(table.showOnDirectory, table.isPubliclyVisible, table.profileVisibility),
]);
