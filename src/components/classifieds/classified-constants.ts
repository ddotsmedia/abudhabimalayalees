// Deliberately NOT 'use client' — classified-card.tsx became a client
// component in Classifieds Phase 3 (the favorite-heart button needs
// hooks), and every export of a 'use client' module becomes a client
// reference at the RSC boundary, even a plain function. The detail
// page (a Server Component) calling formatPrice()/reading the label
// maps directly broke as "Attempted to call formatPrice() from the
// server but formatPrice is on the client" the moment those lived in
// classified-card.tsx — caught by the real build/runtime, not
// tsc/lint (neither flags this). Pure constants and functions with no
// hooks live here instead, importable from both server and client
// code. See BLOCKERS.md.
export const CLASSIFIED_CATEGORY_VALUES = ['for-sale', 'wanted', 'rent', 'services', 'other', 'rooms'] as const;

export const CLASSIFIED_CATEGORY_LABELS: Record<string, string> = {
  'for-sale': 'For Sale',
  wanted: 'Wanted',
  rent: 'Rent',
  services: 'Services',
  other: 'Other',
  rooms: 'Rooms for rent',
};

export const CLASSIFIED_CONDITION_LABELS: Record<string, string> = {
  new: 'New',
  used: 'Used',
  refurbished: 'Refurbished',
};

export function formatPrice(price: number | null) {
  if (price == null) return null;
  return `AED ${price.toLocaleString()}`;
}
