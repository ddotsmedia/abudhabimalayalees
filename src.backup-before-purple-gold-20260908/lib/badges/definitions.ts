import type { BADGE_CATEGORY_VALUES, BADGE_TIER_VALUES } from '@/server/db/schema/enums';
import type { BadgeCriteria } from './criteria';

export type BadgeDefinition = {
  name: string;
  description: string;
  icon: string; // lucide-react icon name, mapped client-side (badge-icon.tsx)
  category: (typeof BADGE_CATEGORY_VALUES)[number];
  tier: (typeof BADGE_TIER_VALUES)[number];
  criteria: BadgeCriteria;
};

// Profile Enhancement Phase 2.6 task 2 — the brief's own literal
// 15-badge list. Every `criteria` value is a REAL signal from this
// schema (see criteria.ts's own header comment); reconciliations from
// the brief's literal description are called out per badge below.
export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    name: 'Verified Identity',
    description: 'Verified both your email and phone number.',
    icon: 'ShieldCheck',
    category: 'identity',
    tier: 'bronze',
    criteria: { type: 'verification_badges', requires: ['email', 'phone'] },
  },
  {
    name: 'First Post',
    description: 'Posted your first classified listing.',
    icon: 'FileEdit',
    category: 'engagement',
    tier: 'bronze',
    // "Post" has no generic meaning in this schema (no forum/feed
    // exists) — classifieds is the one place any member can publish
    // public content, so "post" is read as "classified listing" here
    // and in "Community Champion" below.
    criteria: { type: 'classifieds_count', threshold: 1 },
  },
  {
    name: 'Helpful',
    description: 'Written 5 or more reviews for other members or businesses.',
    icon: 'ThumbsUp',
    category: 'community',
    tier: 'silver',
    // "Answers" has no real backing system (business Q&A answering is
    // owner-only, not a general community feature) — substituted with
    // review-writing, this app's actual "help other members with your
    // input" signal.
    criteria: { type: 'reviews_written', threshold: 5 },
  },
  {
    name: 'Connector',
    description: 'Started conversations with 10 or more different members.',
    icon: 'Users',
    category: 'community',
    tier: 'silver',
    // No connections/follow system exists anywhere in this app
    // (confirmed — same gap Profile Enhancement Phase 1.5's own
    // `conversationsStarted` column already reconciled for
    // "connectionsAdded"). Reused that exact substitution here: count
    // of distinct conversation partners across classifieds messaging.
    criteria: { type: 'conversation_partners', threshold: 10, role: 'any' },
  },
  {
    name: 'Top Rated',
    description: 'Maintained a 4.5+ average rating as a classifieds seller.',
    icon: 'Star',
    category: 'professional',
    tier: 'gold',
    criteria: { type: 'seller_rating', minAvgRating: 4.5, minRatings: 1 },
  },
  {
    name: 'Business Owner',
    description: 'Registered a business on the directory.',
    icon: 'Building2',
    category: 'professional',
    tier: 'bronze',
    criteria: { type: 'business_owner', threshold: 1 },
  },
  {
    name: 'Job Poster',
    description: 'Posted a job opening on the jobs board.',
    icon: 'Briefcase',
    category: 'professional',
    tier: 'bronze',
    criteria: { type: 'jobs_posted', threshold: 1 },
  },
  {
    name: 'Event Organizer',
    description: 'Organized a community event.',
    icon: 'CalendarDays',
    category: 'community',
    tier: 'silver',
    criteria: { type: 'events_organized', threshold: 1 },
  },
  {
    name: 'Community Champion',
    description: 'Posted 50 or more classified listings.',
    icon: 'Trophy',
    category: 'community',
    tier: 'gold',
    criteria: { type: 'classifieds_count', threshold: 50 },
  },
  {
    name: 'Mentor',
    description: 'Helped 10 or more buyers as a classifieds seller.',
    icon: 'HandHeart',
    category: 'community',
    tier: 'gold',
    // Same "no mentorship system exists" gap as Connector — reuses the
    // identical conversation-partner signal, scoped to the seller side
    // (helping buyers) rather than either side, to be a distinct real
    // signal from Connector's "any role" count.
    criteria: { type: 'conversation_partners', threshold: 10, role: 'seller' },
  },
  {
    name: 'Early Adopter',
    description: 'One of the first 100 members to join the platform.',
    icon: 'Rocket',
    category: 'identity',
    tier: 'platinum',
    criteria: { type: 'early_adopter', rank: 100 },
  },
  {
    name: 'Profile Complete',
    description: 'Reached 100% profile completeness.',
    icon: 'BadgeCheck',
    category: 'identity',
    tier: 'silver',
    criteria: { type: 'profile_completeness', threshold: 100 },
  },
  {
    name: 'Skill Master',
    description: 'Added 10 or more skills to your profile.',
    icon: 'Sparkles',
    category: 'professional',
    tier: 'silver',
    criteria: { type: 'skills_count', threshold: 10 },
  },
  {
    name: 'Active Member',
    description: 'Been a member for 30+ days and stayed active in the last week.',
    icon: 'Flame',
    category: 'engagement',
    tier: 'bronze',
    // No login-history log exists anywhere in this app — only a single
    // `lastLogin` timestamp (Profile Enhancement Phase 1.5), not a
    // consecutive-day streak. Approximated as "account 30+ days old and
    // logged in within the last 7 days" rather than a true streak —
    // disclosed, not a silent stand-in.
    criteria: { type: 'active_recency', minAccountAgeDays: 30, maxDaysSinceLogin: 7 },
  },
  {
    name: 'Super Contributor',
    description: 'Reached 100 combined activities across the platform.',
    icon: 'Crown',
    category: 'engagement',
    tier: 'platinum',
    // "Activities" = classifieds listings + reviews written + jobs
    // posted + events organized + businesses registered, the full set
    // of real self-service content-creation actions this app has.
    criteria: { type: 'total_activities', threshold: 100 },
  },
];
