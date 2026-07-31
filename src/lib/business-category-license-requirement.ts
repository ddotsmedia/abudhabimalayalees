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

// Advanced Business Registration Form, round 2 — the new
// `CategoryTreeSelect`'s own 3-tier color-coded badge (green/simple,
// yellow/moderate docs, red/strict), keyed by the new hierarchical
// tree's Level 1 slug rather than the flat legacy enum above (the tree
// is what the new Step 1 UI actually selects against). Same disclosed-
// judgment-call posture as the 2-tier set above — a curated UI hint
// about which of this task's 4 seeded Level 1 groups are typically
// under stricter UAE regulatory scrutiny, not an authoritative DED/
// municipality/RERA/DOH classification this app has any real data
// source for. Healthcare (DOH facility licensing) and Real Estate
// (RERA broker/developer registration) are the two genuinely
// strict-tier groups; Food & Beverage (municipality food-safety permit)
// and Salon & Spa (health/beauty permit) are real but comparatively
// lighter-weight requirements.
export type LicenseVerificationTier = 'green' | 'yellow' | 'red';

export const CATEGORY_TREE_LEVEL1_LICENSE_TIER: Record<string, LicenseVerificationTier> = {
  'food-beverage': 'yellow',
  healthcare: 'red',
  'salon-spa': 'yellow',
  'real-estate': 'red',
};

export const LICENSE_VERIFICATION_TIER_COPY: Record<LicenseVerificationTier, { label: string; hint: string }> = {
  green: { label: 'Simple', hint: 'Standard trade license only — no extra sector documents typically required.' },
  yellow: {
    label: 'Moderate documentation',
    hint: 'This category commonly requires an additional sector permit (e.g. food safety, health & beauty) alongside your trade license.',
  },
  red: {
    label: 'Strict verification',
    hint: 'This category is under strict UAE regulatory scrutiny — expect additional authority approvals (e.g. DOH, RERA) beyond a standard trade license.',
  },
};
