import { pgTable, uuid, varchar, timestamp, unique } from 'drizzle-orm/pg-core';
import { members } from './members';
import { skillProficiencyEnum } from './enums';

// Registration Phase 2.2 — a real catalog table (not a hardcoded enum
// like UAE_AREA_VALUES/BUSINESS_CATEGORY_VALUES) since the brief's
// addSkill upserts by slug: a member can add a skill that isn't in the
// seeded 50-100, growing the catalog over time. `category` is nullable —
// seeded rows are categorized, but a member-added skill has no category
// until an admin curates one later (no such curation UI exists yet).
export const skills = pgTable('skills', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 100 }).notNull(),
  slug: varchar('slug', { length: 100 }).notNull().unique(),
  category: varchar('category', { length: 100 }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// A member can add a given skill at most once — enforced at the DB level
// (unique constraint), same "backstop, don't just pre-check" pattern as
// favorites' one-per-user-per-listing constraint. Cascades on either side
// being deleted.
export const memberSkills = pgTable(
  'member_skills',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    skillId: uuid('skill_id')
      .notNull()
      .references(() => skills.id, { onDelete: 'cascade' }),
    proficiencyLevel: skillProficiencyEnum('proficiency_level'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [unique('member_skills_member_skill_unique').on(table.memberId, table.skillId)]
);
