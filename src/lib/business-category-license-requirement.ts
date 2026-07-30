import type { BUSINESS_CATEGORY_VALUES } from '@/server/db/schema/enums';

// Advanced Business Registration Form — Step 1's own "show a warning if
// this category requires license verification." Trade-license upload
// and admin verification are already a universal part of this app's
// registration flow for every business regardless of category (see
// businesses.ts's own `uploadLicense`/`saveLicenseDetails` and
// verification-level.ts) — nothing in this schema actually gates that
// requirement per category today, and this list doesn't change that.
// This is purely the UI hint the task asks for: a curated, disclosed
// judgment call about which UAE business categories are typically
// under stricter regulatory scrutiny (food safety, health, financial
// services, vehicle trade), not an authoritative DED/municipality
// classification this app has any real data source for.
export const CATEGORIES_REQUIRING_LICENSE_VERIFICATION: ReadonlySet<(typeof BUSINESS_CATEGORY_VALUES)[number]> = new Set([
  'restaurant',
  'grocery',
  'medical',
  'catering',
  'automotive',
  'finance',
]);
