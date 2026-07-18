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
  // Registration Phase 2.2 — count, not a boolean: the weight is "has at
  // least one skill," but callers already have the count on hand (from
  // a member_skills join) and passing a raw count is one less place to
  // get an off-by-one boolean-coercion wrong.
  skillsCount: number;
};

// Weights match the brief's Phase 2.1 formula exactly: avatar 20,
// career_level 15, summary 20, interests_areas 15, skills 15, location 15
// — sums to 100. Phase 2.2 (this one) is what finally gives `skills` a
// real column to check; until it shipped, MAX_ACHIEVABLE_COMPLETENESS was
// 85, not 100 (see BLOCKERS.md #110 for that history).
export const COMPLETENESS_WEIGHTS = {
  photo: 20,
  careerLevel: 15,
  professionalSummary: 20,
  interestsAreas: 15,
  skills: 15,
  location: 15,
} as const;

export const MAX_ACHIEVABLE_COMPLETENESS = Object.values(COMPLETENESS_WEIGHTS).reduce((a, b) => a + b, 0);

export function computeCompletenessScore(inputs: CompletenessInputs): number {
  let score = 0;
  if (inputs.photo) score += COMPLETENESS_WEIGHTS.photo;
  if (inputs.careerLevel) score += COMPLETENESS_WEIGHTS.careerLevel;
  if (inputs.professionalSummary?.trim()) score += COMPLETENESS_WEIGHTS.professionalSummary;
  if (inputs.interestsAreas?.trim()) score += COMPLETENESS_WEIGHTS.interestsAreas;
  if (inputs.skillsCount > 0) score += COMPLETENESS_WEIGHTS.skills;
  if (inputs.uaeArea) score += COMPLETENESS_WEIGHTS.location;
  return score;
}

export type CompletenessBreakdownItem = { key: string; label: string; complete: boolean; points: number };

// Registration Phase 7.1 — same "one function, shared by client and
// server" reasoning as `computeCompletenessScore` above: this just adds
// per-field labels/completion flags on top of the identical checks, so
// the /complete-profile live preview and the new profile.
// getCompletionProgress procedure can never disagree on what a field is
// called or whether it counts as done.
export function buildCompletenessBreakdown(inputs: CompletenessInputs): CompletenessBreakdownItem[] {
  return [
    { key: 'photo', label: 'Add a profile photo', complete: !!inputs.photo, points: COMPLETENESS_WEIGHTS.photo },
    { key: 'careerLevel', label: 'Set your career level', complete: !!inputs.careerLevel, points: COMPLETENESS_WEIGHTS.careerLevel },
    {
      key: 'professionalSummary',
      label: 'Write a professional summary',
      complete: !!inputs.professionalSummary?.trim(),
      points: COMPLETENESS_WEIGHTS.professionalSummary,
    },
    {
      key: 'interestsAreas',
      label: 'Add your areas of interest',
      complete: !!inputs.interestsAreas?.trim(),
      points: COMPLETENESS_WEIGHTS.interestsAreas,
    },
    { key: 'skills', label: 'Add at least one skill', complete: inputs.skillsCount > 0, points: COMPLETENESS_WEIGHTS.skills },
    { key: 'location', label: 'Set your UAE location', complete: !!inputs.uaeArea, points: COMPLETENESS_WEIGHTS.location },
  ];
}
