// Registration Phase 7.1 — business-side sibling of
// profile-completeness.ts, same "shared, pure, no server-only imports"
// shape. Task 1's own field list is "photo + hours + category + location
// + description + staff" — `staff` has no corresponding column anywhere
// on `businesses` (checked before writing this; this schema has never
// tracked a staff/employee count) and task 1 explicitly says "no new
// migrations needed" this phase, so `staff` is dropped rather than
// requiring a new column. The other 5 fields' weights are redistributed
// to still sum to 100. See BLOCKERS.md.
export type BusinessCompletenessInputs = {
  logoUrl: string | null;
  description: string | null;
  category: string | null;
  area: string | null;
  businessHours: string | null;
};

export const BUSINESS_COMPLETENESS_WEIGHTS = {
  logoUrl: 25,
  description: 20,
  category: 15,
  area: 20,
  businessHours: 20,
} as const;

export const MAX_ACHIEVABLE_BUSINESS_COMPLETENESS = Object.values(BUSINESS_COMPLETENESS_WEIGHTS).reduce((a, b) => a + b, 0);

// `category` is a NOT NULL enum defaulting to 'other' (see
// businesses.ts) — a plain truthiness check would always pass, since
// the column is never actually empty. "Complete" here means the owner
// picked a real category rather than leaving the generic default.
export function computeBusinessCompletenessScore(inputs: BusinessCompletenessInputs): number {
  let score = 0;
  if (inputs.logoUrl) score += BUSINESS_COMPLETENESS_WEIGHTS.logoUrl;
  if (inputs.description?.trim()) score += BUSINESS_COMPLETENESS_WEIGHTS.description;
  if (inputs.category && inputs.category !== 'other') score += BUSINESS_COMPLETENESS_WEIGHTS.category;
  if (inputs.area?.trim()) score += BUSINESS_COMPLETENESS_WEIGHTS.area;
  if (inputs.businessHours?.trim()) score += BUSINESS_COMPLETENESS_WEIGHTS.businessHours;
  return score;
}

export type BusinessCompletenessBreakdownItem = { key: string; label: string; complete: boolean; points: number };

export function buildBusinessCompletenessBreakdown(inputs: BusinessCompletenessInputs): BusinessCompletenessBreakdownItem[] {
  return [
    { key: 'logoUrl', label: 'Add a business photo or logo', complete: !!inputs.logoUrl, points: BUSINESS_COMPLETENESS_WEIGHTS.logoUrl },
    {
      key: 'description',
      label: 'Write a business description',
      complete: !!inputs.description?.trim(),
      points: BUSINESS_COMPLETENESS_WEIGHTS.description,
    },
    {
      key: 'category',
      label: 'Choose a specific category',
      complete: !!inputs.category && inputs.category !== 'other',
      points: BUSINESS_COMPLETENESS_WEIGHTS.category,
    },
    { key: 'area', label: 'Set your business location', complete: !!inputs.area?.trim(), points: BUSINESS_COMPLETENESS_WEIGHTS.area },
    {
      key: 'businessHours',
      label: 'Add your business hours',
      complete: !!inputs.businessHours?.trim(),
      points: BUSINESS_COMPLETENESS_WEIGHTS.businessHours,
    },
  ];
}
