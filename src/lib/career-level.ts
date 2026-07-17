import type { CAREER_LEVEL_VALUES } from '@/server/db/schema/enums';

// Registration Phase 2.3 — shared label/description text for career_level,
// used by the /complete-profile select (task 1's "shows description for
// each level"), the directory/admin badges, and nowhere else, so keeping
// it in one place means the badge text and the form's own option labels
// can never drift apart.
export type CareerLevel = (typeof CAREER_LEVEL_VALUES)[number];

export const CAREER_LEVEL_LABELS: Record<CareerLevel, string> = {
  entry: 'Entry Level',
  mid: 'Mid-Level',
  senior: 'Senior',
  exec: 'Executive',
  entrepreneur: 'Entrepreneur',
};

export const CAREER_LEVEL_DESCRIPTIONS: Record<CareerLevel, string> = {
  entry: 'Just starting out, or within the first few years of your career.',
  mid: 'Several years of experience, working independently in your role.',
  senior: 'Deep expertise — often mentoring others or leading projects.',
  exec: 'Leading teams or an organization at a senior leadership level.',
  entrepreneur: 'Running or building your own business or venture.',
};
