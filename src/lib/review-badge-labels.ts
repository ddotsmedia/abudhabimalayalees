import type { ReviewBadgeType } from '@/server/db/schema/businesses';

// Business Directory Phase 1.3 task 3's "tooltip explains criteria" —
// plain constants, safe to import from a client component (unlike
// src/server/jobs/review-badges.ts, which pulls in a real DB
// connection). Emoji match the task's own literal labels.
export const REVIEW_BADGE_INFO: Record<ReviewBadgeType, { label: string; emoji: string; criteria: string }> = {
  top_rated: {
    label: 'Top Rated',
    emoji: '⭐',
    criteria: '4.5+ average rating from at least 10 reviews.',
  },
  most_reviewed: {
    label: 'Most Reviewed',
    emoji: '',
    criteria: 'More than 50 reviews.',
  },
  rising_star: {
    label: 'Rising Star',
    emoji: '📈',
    criteria: 'Average rating rose by 1 point or more over the last 30 days.',
  },
};
