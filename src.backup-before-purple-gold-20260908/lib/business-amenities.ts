// Advanced Business Directory Listing Page — task's own literal
// amenities list. A fixed constant, not a DB enum (see businesses.ts's
// own schema comment) — this is a small, closed checklist, not a
// growing catalog the way skills.ts's own free-growing table is.
//
// Business Registration Steps 5-7 — Step 6's "Special Features/
// Amenities... grouped: Facilities/Dining/Dietary/Services/
// Certifications." Additive: every one of the 7 original values stays
// exactly as-is (still ungrouped in the sense that `dine_in`/`takeout`/
// `delivery`/`outdoor_seating`/`wifi`/`parking` already existed and are
// simply assigned into their natural group below; `alcohol` doesn't map
// to any of the brief's 5 named groups, so it's placed in Facilities as
// the closest fit rather than invented a 6th group for one value).
// Still one flat `businesses.amenities` jsonb string array (Business
// Directory Phase — see businesses.ts's own comment on that column) —
// grouping is a pure display concern (`AMENITY_GROUPS` below), not a
// second data shape.
export const AMENITY_VALUES = [
  'wifi',
  'parking',
  'delivery',
  'dine_in',
  'takeout',
  'outdoor_seating',
  'alcohol',
  // Business Registration Steps 5-7 — new values, one per the brief's
  // own worked example per group.
  'handicap_access',
  'catering',
  'private_events',
  'vegan',
  'halal_food',
  'organic_food',
  'gluten_free',
  'women_only',
  'prayer_room',
  'childcare',
  'pet_friendly',
  'iso_certified',
  'organic_certified',
  'halal_certified',
] as const;
export type Amenity = (typeof AMENITY_VALUES)[number];

export const AMENITY_LABELS: Record<Amenity, string> = {
  wifi: 'WiFi',
  parking: 'Parking',
  delivery: 'Delivery',
  dine_in: 'Dine-in',
  takeout: 'Takeout',
  outdoor_seating: 'Outdoor seating',
  alcohol: 'Alcohol',
  handicap_access: 'Handicap access',
  catering: 'Catering',
  private_events: 'Private events',
  vegan: 'Vegan',
  halal_food: 'Halal',
  organic_food: 'Organic',
  gluten_free: 'Gluten-free',
  women_only: 'Women-only',
  prayer_room: 'Prayer room',
  childcare: 'Childcare',
  pet_friendly: 'Pet-friendly',
  iso_certified: 'ISO certified',
  organic_certified: 'Organic certified',
  halal_certified: 'Halal certified',
};

// Business Registration Steps 5-7 — Step 6's own 5 named groups, task's
// own literal per-group item lists (re-using the 6 pre-existing values
// that already matched one of these groups instead of duplicating
// them). Order here is display order.
export const AMENITY_GROUPS: { label: string; values: Amenity[] }[] = [
  { label: 'Facilities', values: ['wifi', 'parking', 'handicap_access', 'outdoor_seating', 'alcohol'] },
  { label: 'Dining', values: ['dine_in', 'takeout', 'delivery', 'catering', 'private_events'] },
  { label: 'Dietary', values: ['vegan', 'halal_food', 'organic_food', 'gluten_free'] },
  { label: 'Services', values: ['women_only', 'prayer_room', 'childcare', 'pet_friendly'] },
  { label: 'Certifications', values: ['iso_certified', 'organic_certified', 'halal_certified'] },
];
