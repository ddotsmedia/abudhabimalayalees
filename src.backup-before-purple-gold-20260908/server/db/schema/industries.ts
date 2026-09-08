import { pgTable, uuid, varchar, text, jsonb, integer, timestamp } from 'drizzle-orm/pg-core';
import { BUSINESS_CATEGORY_VALUES, SUPPLIER_TYPE_VALUES } from './enums';

type BusinessCategoryValue = (typeof BUSINESS_CATEGORY_VALUES)[number];
type SupplierTypeValue = (typeof SUPPLIER_TYPE_VALUES)[number];

// Business Directory Phase 10.4 -- a curated, flat (not hierarchical,
// unlike `product_categories`) reference table for landing-page
// "industries." Genuinely distinct from every existing category
// concept in this schema: `businesses.category` is a single enum a
// business itself picks, `product_categories` is a 3-level *product*
// taxonomy, and neither alone covers all 5 of this phase's own named
// industries (building-materials/manufacturing map onto the product
// taxonomy; healthcare/retail map onto `businessCategoryEnum`;
// automotive maps onto both). Each row is a curated *blend* of up to
// three independent matching signals -- a business belongs to an
// industry if ANY of them match (see pages.ts's own `getIndustryPage`
// for the OR logic):
//   - `businessCategories`: businesses.category values (e.g. 'medical'
//     for Healthcare, 'retail' for Retail, 'automotive' for Automotive)
//   - `productCategorySlugs`: `product_categories` Level 1 slugs (e.g.
//     'building-materials', 'automotive-parts') -- a business matches
//     if it has an active product under that slug's descendant subtree
//   - `supplierTypes`: Business Directory Phase 8.2's supplier-type
//     tags (e.g. 'manufacturer' for Manufacturing, which has no
//     matching `businessCategoryEnum` value at all)
// At least one of the three is non-empty for every real row (enforced
// by convention, not a DB constraint -- this is small, admin-curated
// reference data, same posture as `product_categories`' own seed).
export const industries = pgTable('industries', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: varchar('slug', { length: 160 }).notNull().unique(),
  name: varchar('name', { length: 150 }).notNull(),
  description: text('description'),
  heroImageUrl: text('hero_image_url'),
  businessCategories: jsonb('business_categories').$type<BusinessCategoryValue[]>().notNull().default([]),
  productCategorySlugs: jsonb('product_category_slugs').$type<string[]>().notNull().default([]),
  supplierTypes: jsonb('supplier_types').$type<SupplierTypeValue[]>().notNull().default([]),
  displayOrder: integer('display_order').notNull().default(0),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});
