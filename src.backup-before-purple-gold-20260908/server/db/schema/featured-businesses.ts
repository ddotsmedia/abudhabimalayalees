import { pgTable, uuid, timestamp, boolean, index } from 'drizzle-orm/pg-core';
import { businesses } from './businesses';
import { productCategories } from './product-categories';
import { featuredTypeEnum } from './enums';

// Business Directory Phase 12.1 -- time-bound, admin-curated "featured
// campaign" slots, genuinely distinct from the existing plain
// `businesses.isFeatured` boolean (a simple, permanent admin toggle
// used across this app's own ranking/badge logic since early on). This
// table models a real campaign: which placement it runs in
// (`featuredType`), for how long (`startDate`/`endDate`), and whether
// it's currently switched on (`isActive` -- an admin can pause a
// campaign without deleting/losing its date range).
//
// `categoryId` is an unbriefed-but-necessary addition -- task 1's own
// literal column list has no way to record *which* category a
// `'category_page'` feature belongs to, but task 3's own "each category
// page shows 'Featured in [Category]'" and task 4's own "first in
// results for category if featured on category page" both require
// exactly that. References `product_categories` (the same taxonomy
// `/categories/[slug]` and Business Directory Phase 10.3's
// `search.advancedSearch` already use), `onDelete: 'cascade'` since a
// feature slot tied to a category that no longer exists is meaningless.
// Nullable -- only ever set for `featuredType: 'category_page'` rows;
// `'directory_homepage'`/`'search_results'` rows leave it null (enforced
// in `admin.createFeaturedBusiness`, not a DB constraint, same
// "app-level enforcement of a conditional field" posture this schema
// already uses elsewhere, e.g. Business Directory Phase 9.1's `products.
// categoryId` conditional auto-populate logic).
export const featuredBusinesses = pgTable(
  'featured_businesses',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    featuredType: featuredTypeEnum('featured_type').notNull(),
    categoryId: uuid('category_id').references(() => productCategories.id, { onDelete: 'cascade' }),
    startDate: timestamp('start_date').notNull(),
    endDate: timestamp('end_date').notNull(),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    // Backs every public read (`featured.getFeaturedForHomepage`/
    // `getFeaturedForCategory`) and the admin cap-check
    // (`admin.createFeaturedBusiness`) -- all of them filter on
    // `featuredType` + `isActive` first.
    index('featured_businesses_type_active_idx').on(table.featuredType, table.isActive),
    index('featured_businesses_category_id_idx').on(table.categoryId),
    index('featured_businesses_business_id_idx').on(table.businessId),
  ]
);
