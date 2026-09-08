import { pgTable, uuid, varchar, text, integer, timestamp, jsonb, check, index, type AnyPgColumn } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { user } from './auth';

// Advanced Business Registration Form, round 2 (Steps 1-2 enhancement) —
// a REAL hierarchical (Level 1/2/3) taxonomy for a business's own
// top-level category, distinct from three pre-existing, unrelated
// concepts already in this schema: `businesses.category`
// (businessCategoryEnum/BUSINESS_CATEGORY_VALUES, enums.ts — a flat
// 14-value legacy enum, unchanged by this table), `productCategories`
// (product-categories.ts, Business Directory Phase 10.2 — a taxonomy
// for individual *products/services* a business lists, not the
// business's own category), and `BUSINESS_TYPE_VALUES` (the entity's
// legal structure — sole proprietor/LLC/etc, an orthogonal axis).
//
// The prior "Advanced Business Registration Form" phase explicitly
// considered and rejected building this exact tree (see that phase's
// own comment on `businesses.getCategoryCounts`: "businessCategory is a
// flat 14-value enum... not a tree with sub-categories") and shipped a
// flat, searchable, popularity-ordered list instead. This task's brief
// explicitly asks for a real collapsible tree with a worked 3-level
// example ("Food & Beverage > Restaurant > Italian"), which the flat
// enum structurally cannot express — so this phase makes the schema
// call the prior one declined to make. See BLOCKERS.md for the full
// reconciliation.
//
// Modeled exactly on `productCategories`' own self-referencing
// parent/child pattern (same file header reasoning applies here:
// self-referencing `parentId` avoids three separate level-specific
// tables; `onDelete: 'cascade'` on `parentId` is safe because this is
// seeded, admin-curated reference data with no owner-facing delete UI,
// same as that table). `businesses.categoryId` (see businesses.ts)
// references a leaf (or any) node here via `onDelete: 'set null'`
// instead — a real business row must never be deleted just because its
// category was reorganized, same distinction `productCategories`' own
// header comment draws against `products.categoryId`.
export const businessCategories = pgTable(
  'business_categories',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 150 }).notNull(),
    slug: varchar('slug', { length: 160 }).notNull().unique(),
    parentId: uuid('parent_id').references((): AnyPgColumn => businessCategories.id, { onDelete: 'cascade' }),
    description: text('description'),
    level: integer('level').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    check('business_categories_level_range', sql`${table.level} >= 1 AND ${table.level} <= 3`),
    index('business_categories_parent_id_idx').on(table.parentId),
    index('business_categories_level_idx').on(table.level),
  ]
);

// Registration Phase — resumable in-progress business registration
// (task's own "auto-save every 30s to... the database (so a signed-in
// user can resume registration later)"). No existing draft-persistence
// mechanism covers this: `businesses.status`'s own 'draft' value (see
// enums.ts) describes an already-INSERTED business row pending
// publish, not an unsaved, pre-submission form still being filled in —
// `registerBusiness` is a one-shot INSERT only called on final submit,
// so there is no row to attach in-progress Step 1-2 field values to
// before that point. One draft per signed-in user (unique `ownerId`,
// upsert on save) — a member filling out the form twice in two tabs
// overwrites, not forks, the same as every other "resume where you
// left off" feature in this app would be expected to behave. Plain
// `jsonb` blob rather than a column per field: the draft shape must
// track this form's own client-side state 1:1 and would otherwise need
// a schema migration every time a form field is added/renamed — the
// same reasoning this schema already applies to `businesses.amenities`/
// `companyValues` for a small, form-shaped, non-relational value.
// Anonymous/pre-auth visitors still get the task's other required
// mechanism (localStorage) purely client-side; this table only ever
// backs the signed-in "resume later" case. `ownerId` cascades on user
// deletion (unlike `businesses.ownerId`'s own `set null`) — a draft with
// no owner to resume it is meaningless dead data, not a record worth
// preserving the way a published business listing is.
export const businessRegistrationDrafts = pgTable('business_registration_drafts', {
  id: uuid('id').primaryKey().defaultRandom(),
  ownerId: text('owner_id')
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: 'cascade' }),
  formData: jsonb('form_data').notNull(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});
