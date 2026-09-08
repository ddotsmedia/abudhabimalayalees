import { pgTable, uuid, varchar, text, boolean, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';
import { professionCategoryEnum } from './enums';

// Dynamic Profession/Role Management — admin-manageable catalog of
// selectable profession/job-title entries, grouped by `category`
// (PROFESSION_CATEGORY_VALUES — see enums.ts's own comment on why this
// is a distinct concept from the pre-existing `professionalRole` field
// on `members`). Drives both /admin/professions (CRUD) and the public,
// unauthenticated registration-time picker (professions.getActive).
//
// Soft-deleted via `deletedAt`, not hard-deleted — the task's own brief
// asked to "follow the same convention" other admin-managed entities in
// this app use, and the one real precedent in this schema
// (skill_endorsements/notifications) is a nullable `deletedAt` filtered
// with `IS NULL`, not an `is_deleted` boolean.
//
// Unique on (name, category), not name alone — this task's own default
// seed list reuses the literal name "Other" across 4 different
// categories (freelancer/business/educator/recruiter), so a plain
// per-name uniqueness would reject the seed's own data. The composite
// index is what the idempotent seed script's
// `onConflictDoUpdate(target: [name, category])` arbitrates against —
// see seed-professions.ts and BLOCKERS.md.
export const professions = pgTable(
  'professions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 150 }).notNull(),
    description: text('description'),
    icon: text('icon'),
    category: professionCategoryEnum('category').notNull(),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => [uniqueIndex('professions_name_category_unique').on(table.name, table.category)]
);
