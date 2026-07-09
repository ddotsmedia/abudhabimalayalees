import { pgEnum } from 'drizzle-orm/pg-core';

export const userRoleEnum = pgEnum('user_role', ['member', 'admin']);

export const postCategoryEnum = pgEnum('post_category', ['news', 'events', 'announcements', 'general']);
export const postStatusEnum = pgEnum('post_status', ['draft', 'published', 'archived']);

export const eventCategoryEnum = pgEnum('event_category', ['cultural', 'religious', 'social', 'educational', 'sports', 'charity', 'other']);
export const eventTypeEnum = pgEnum('event_type', ['online', 'offline', 'hybrid']);
export const eventStatusEnum = pgEnum('event_status', ['draft', 'published', 'cancelled', 'completed']);

// Matches the legacy site's directory.html area filter exactly (verified
// against the live options, not guessed — see BLOCKERS.md Phase 3).
export const UAE_AREA_VALUES = [
  'Abu Dhabi City',
  'Al Ain',
  'Al Dhafra',
  'Musaffah',
  'Khalifa City',
  'Mohammed Bin Zayed City',
  'Ruwais',
  'Other',
] as const;
export const uaeAreaEnum = pgEnum('uae_area', UAE_AREA_VALUES);

export const membershipTypeEnum = pgEnum('membership_type', ['general', 'life', 'honorary']);
export const membershipStatusEnum = pgEnum('membership_status', ['active', 'inactive', 'pending']);

export const adTypeEnum = pgEnum('ad_type', ['banner_top', 'banner_bottom', 'sidebar', 'sponsored_post', 'event_sponsor', 'newsletter']);
export const adPlacementEnum = pgEnum('ad_placement', ['homepage', 'events', 'news', 'gallery', 'members', 'all_pages']);
export const adPackageEnum = pgEnum('ad_package', ['bronze', 'silver', 'gold', 'platinum', 'custom']);
export const adStatusEnum = pgEnum('ad_status', ['pending', 'active', 'paused', 'expired', 'rejected']);

export const contentSectionEnum = pgEnum('content_section', ['home', 'about', 'contact']);

// Matches the legacy Business.js Mongoose enum + business-directory.html's
// CAT_LABELS exactly (verified against the live source, not guessed — see
// BLOCKERS.md Phase 4).
export const BUSINESS_CATEGORY_VALUES = [
  'restaurant',
  'grocery',
  'medical',
  'travel',
  'catering',
  'typing',
  'salon',
  'retail',
  'services',
  'education',
  'realestate',
  'automotive',
  'finance',
  'other',
] as const;
export const businessCategoryEnum = pgEnum('business_category', BUSINESS_CATEGORY_VALUES);
export const businessStatusEnum = pgEnum('business_status', ['draft', 'published']);
