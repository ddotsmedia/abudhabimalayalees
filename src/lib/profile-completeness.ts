// Registration Phase 2.1 — shared profile-completeness scoring. Pure
// function, no server-only imports, so both the members tRPC router and
// the live client-side progress bar on /complete-profile compute the same
// number the same way.
export type CompletenessInputs = {
  photo: string | null;
  uaeArea: string | null;
  careerLevel: string | null;
  professionalSummary: string | null;
  interestsAreas: string | null;
};

// Weights match the brief exactly: avatar 20, career_level 15, summary 20,
// interests_areas 15, skills 15, location 15 (sums to 100). `skills` has
// no column yet — it's explicitly Phase 2.2 in the brief — so it's left
// out of the sum below rather than invented. That means 85, not 100, is
// the real ceiling until Phase 2.2 ships; see BLOCKERS.md.
export const COMPLETENESS_WEIGHTS = {
  photo: 20,
  careerLevel: 15,
  professionalSummary: 20,
  interestsAreas: 15,
  location: 15,
} as const;

export const MAX_ACHIEVABLE_COMPLETENESS = Object.values(COMPLETENESS_WEIGHTS).reduce((a, b) => a + b, 0);

export function computeCompletenessScore(inputs: CompletenessInputs): number {
  let score = 0;
  if (inputs.photo) score += COMPLETENESS_WEIGHTS.photo;
  if (inputs.careerLevel) score += COMPLETENESS_WEIGHTS.careerLevel;
  if (inputs.professionalSummary?.trim()) score += COMPLETENESS_WEIGHTS.professionalSummary;
  if (inputs.interestsAreas?.trim()) score += COMPLETENESS_WEIGHTS.interestsAreas;
  if (inputs.uaeArea) score += COMPLETENESS_WEIGHTS.location;
  return score;
}
