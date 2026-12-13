// Info Hub — the fixed set of guide categories. Kept in code (not the DB) so
// URLs, nav and validation all share one list.
export const INFO_CATEGORIES = [
  { slug: 'newcomers', label: 'Newcomers and arrival' },
  { slug: 'residency', label: 'Residency and visas' },
  { slug: 'housing', label: 'Housing and rent' },
  { slug: 'transport', label: 'Transport and driving' },
  { slug: 'health', label: 'Health and insurance' },
  { slug: 'education', label: 'Education and schools' },
  { slug: 'banking', label: 'Banking and money' },
  { slug: 'jobs', label: 'Jobs and labour rights' },
  { slug: 'utilities', label: 'Utilities and telecom' },
  { slug: 'safety', label: 'Safety and emergency' },
  { slug: 'community', label: 'Culture and community' },
  { slug: 'consular', label: 'Consular and government services' },
] as const;

export type InfoCategorySlug = (typeof INFO_CATEGORIES)[number]['slug'];

export function isInfoCategory(value: string): value is InfoCategorySlug {
  return INFO_CATEGORIES.some((category) => category.slug === value);
}

export function getInfoCategory(slug: string) {
  return INFO_CATEGORIES.find((category) => category.slug === slug) ?? null;
}
