import type { SKILL_PROFICIENCY_VALUES } from '@/server/db/schema/enums';

// Profile Enhancement Phase 1.3 — extracted from complete-profile-form.tsx's
// own local const now that recommended-skills-section.tsx needs the same
// labels too, same "shared once a second real consumer exists" reasoning
// as career-level.ts's own extraction.
export const PROFICIENCY_LABELS: Record<(typeof SKILL_PROFICIENCY_VALUES)[number], string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  expert: 'Expert',
};
