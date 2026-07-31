import { BUSINESS_CATEGORY_VALUES } from '@/server/db/schema/enums';

// Advanced Business Registration Form, round 2 — `businesses.category`
// (the flat legacy enum) stays `.notNull()` and is still read by every
// pre-existing list/filter/search surface (see business-categories.ts's
// own header comment for the full reasoning on why both taxonomies
// coexist). A registration made through the new `CategoryTreeSelect`
// still needs to populate that required legacy column, so this is a
// static, explicit map from each of the new tree's 4 Level 1 groups to
// the closest existing flat value — every leaf under a given Level 1
// group maps to the same legacy value, since the legacy enum has no
// finer granularity to map into (e.g. there is no separate legacy
// 'cafe'/'bakery' value — 'restaurant' is the closest existing match
// for the whole Food & Beverage group). Keyed by the Level 1 slug, not
// name, so it's immune to a future display-label wording change.
const LEVEL_1_SLUG_TO_LEGACY_CATEGORY: Record<string, (typeof BUSINESS_CATEGORY_VALUES)[number]> = {
  'food-beverage': 'restaurant',
  healthcare: 'medical',
  'salon-spa': 'salon',
  'real-estate': 'realestate',
};

export function mapCategoryTreeToLegacy(level1Slug: string): (typeof BUSINESS_CATEGORY_VALUES)[number] {
  return LEVEL_1_SLUG_TO_LEGACY_CATEGORY[level1Slug] ?? 'other';
}
