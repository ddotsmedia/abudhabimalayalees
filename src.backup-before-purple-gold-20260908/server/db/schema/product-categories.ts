import { pgTable, uuid, varchar, text, integer, timestamp, check, index, type AnyPgColumn } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

// Business Directory Phase 10.2 -- a hierarchical (Level 1/2/3) product
// category taxonomy, genuinely distinct from two pre-existing,
// unrelated concepts already in this schema: products.category
// (products.ts, Business Directory Phase 9.1 -- a free-text field used
// by businesses.ts's own ilike search/filter, left untouched by this
// phase for backward compatibility -- see products.ts's own comment on
// the new categoryId column) and businessCategoryEnum/
// BUSINESS_CATEGORY_VALUES (enums.ts -- a business's own single
// top-level category, e.g. 'restaurant'/'grocery'/'medical'). This
// table models a real reference/taxonomy tree (Building Materials ->
// Steel Products -> Steel Pipes) that products.categoryId (below)
// assigns individual products into, independent of either pre-existing
// concept.
//
// Self-referencing parentId (nullable -- a Level 1 row has no
// parent) models the 3-level hierarchy without three separate tables.
// onDelete: 'cascade' on parentId (not 'restrict'): this table has
// no delete UI built this phase (or any phase so far) -- it's seeded,
// admin-only reference data, not something a user or business owner
// can remove through this app. If a Level 1 category is ever deleted
// (a real admin, direct-DB action, same class of operation as editing
// this table's own seed data), cascading to wipe its whole subtree is
// the only coherent outcome -- an orphaned Level 2/3 subtree under a
// deleted parent would be a dangling, meaningless branch of the tree,
// worse than deleting it outright. products.categoryId (products.ts)
// uses 'set null' instead, deliberately different: a real product row
// with real business data behind it must never be deleted just because
// its category was reorganized.
//
// level is a plain integer (1/2/3), not a second enum -- the CHECK
// constraint below is the same "closed range, CHECK-backstopped
// integer column" pattern this schema already uses for
// business_reviews.rating/classified_ratings.rating
// (1-5, business_reviews_rating_range) and
// service_availability.dayOfWeek (0-6).
export const productCategories = pgTable(
  'product_categories',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 150 }).notNull(),
    slug: varchar('slug', { length: 160 }).notNull().unique(),
    parentId: uuid('parent_id').references((): AnyPgColumn => productCategories.id, { onDelete: 'cascade' }),
    description: text('description'),
    iconUrl: text('icon_url'),
    level: integer('level').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    check('product_categories_level_range', sql`${table.level} >= 1 AND ${table.level} <= 3`),
    // Backs categories.getHierarchy's own per-parent child lookup
    // (a query per node while assembling the tree) and
    // categories.getCategoriesByLevel's WHERE level = ? filter.
    index('product_categories_parent_id_idx').on(table.parentId),
    index('product_categories_level_idx').on(table.level),
  ]
);
