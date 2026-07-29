// Advanced Business Directory Listing Page — task's own literal
// amenities list. A fixed constant, not a DB enum (see businesses.ts's
// own schema comment) — this is a small, closed checklist, not a
// growing catalog the way skills.ts's own free-growing table is.
export const AMENITY_VALUES = ['wifi', 'parking', 'delivery', 'dine_in', 'takeout', 'outdoor_seating', 'alcohol'] as const;
export type Amenity = (typeof AMENITY_VALUES)[number];

export const AMENITY_LABELS: Record<Amenity, string> = {
  wifi: 'WiFi',
  parking: 'Parking',
  delivery: 'Delivery',
  dine_in: 'Dine-in',
  takeout: 'Takeout',
  outdoor_seating: 'Outdoor seating',
  alcohol: 'Alcohol',
};
