import { pgEnum } from 'drizzle-orm/pg-core';

export const userRoleEnum = pgEnum('user_role', ['member', 'admin']);

// 'partnership' added 2026-07-10 for the News feature (see BLOCKERS.md) —
// additive enum value, existing 'news'/'events'/'announcements'/'general'
// values already covered most of the News feature's suggested category
// list ('announcement'→'announcements', 'event-recap'→'events'); only
// 'partnership' had no real match.
export const postCategoryEnum = pgEnum('post_category', ['news', 'events', 'announcements', 'general', 'partnership']);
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

// Registration Phase 1.5 — profile privacy tiers. Ranked least-to-most
// restrictive; src/lib/profile-visibility.ts's VISIBILITY_RANK depends on
// this exact order for its comparisons.
export const PROFILE_VISIBILITY_VALUES = ['public', 'members_only', 'private'] as const;
export const profileVisibilityEnum = pgEnum('profile_visibility', PROFILE_VISIBILITY_VALUES);

// Registration Phase 2.1 — onboarding "career level" field. Deliberately a
// new enum rather than reusing job_experience_level: that enum's 'any'
// value (a job-listing filter option) has no meaning for a member's own
// career stage, and the brief's 'exec'/'entrepreneur' values don't line up
// with job_experience_level's 'executive' (entrepreneurs aren't a job
// experience level at all). See BLOCKERS.md.
export const CAREER_LEVEL_VALUES = ['entry', 'mid', 'senior', 'exec', 'entrepreneur'] as const;
export const careerLevelEnum = pgEnum('career_level', CAREER_LEVEL_VALUES);

// Registration Phase 2.2 — skills tagging. Ranked least-to-most
// experienced; src/lib/profile-completeness.ts and the directory/[id]
// skills sort both depend on this order.
export const SKILL_PROFICIENCY_VALUES = ['beginner', 'intermediate', 'expert'] as const;
export const skillProficiencyEnum = pgEnum('skill_proficiency', SKILL_PROFICIENCY_VALUES);

// Registration Phase 8.1 — language toggle. `src/lib/i18n` depends on
// this exact value set (one dictionary file per locale); adding a locale
// later means both a new enum value and a new dictionary together.
export const LOCALE_VALUES = ['en', 'ar', 'ml'] as const;
export const localeEnum = pgEnum('locale', LOCALE_VALUES);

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

// Advanced Business Registration Form — Step 1's own literal 8-value
// legal/structural type list. Distinct from `businessCategoryEnum`
// above (an industry classification — restaurant/retail/medical/etc)
// -- this is the entity's legal structure, an axis nothing on this
// table captured before. Nullable: every business registered before
// this phase has none.
export const BUSINESS_TYPE_VALUES = ['sole_proprietor', 'llc', 'retail', 'manufacturing', 'partnership', 'online', 'startup', 'other'] as const;
export const businessTypeEnum = pgEnum('business_entity_type', BUSINESS_TYPE_VALUES);

// Registration Phase 3.1 — business license/document uploads.
// 'vat_certificate' added Business Directory Phase 8.1 (additive enum
// value) — the phase's own brief literally names 'trade license, VAT
// cert' as example verification documents; 'certificate' already
// existed but is generic (any certificate, not specifically a VAT
// registration certificate), so a dedicated value keeps the document
// type an admin sees on a submitted doc meaningful rather than lumping
// VAT certs in with everything else. See BLOCKERS.md.
// Business Registration Steps 3-4 — 'bank_statement'/'id_copy'/
// 'insurance'/'other' added (additive enum values) for the new unified
// document-verification section's 7-type set (Trade License ==
// 'license', CR == 'registration', VAT Certificate ==
// 'vat_certificate' — all 3 already existed and are reused as-is, not
// duplicated).
export const BUSINESS_DOCUMENT_TYPE_VALUES = ['license', 'certificate', 'registration', 'vat_certificate', 'bank_statement', 'id_copy', 'insurance', 'other'] as const;
export const businessDocumentTypeEnum = pgEnum('business_document_type', BUSINESS_DOCUMENT_TYPE_VALUES);

// Business Registration Steps 3-4 — admin review state for a
// `business_documents` row, distinct from `licenses.isVerified` (which
// only ever covers the trade-license-specific structured record). Every
// document uploaded through the new generalized upload route starts
// 'queued' ("Documents queued for admin review"); an admin resolves it
// via `admin.reviewBusinessDocument`. Pre-existing rows (license uploads
// from before this phase) default to 'queued' too via the column
// default — harmless, since nothing reads this column for those rows
// today.
export const BUSINESS_DOCUMENT_REVIEW_STATUS_VALUES = ['queued', 'approved', 'rejected'] as const;
export const businessDocumentReviewStatusEnum = pgEnum('business_document_review_status', BUSINESS_DOCUMENT_REVIEW_STATUS_VALUES);

// Registration Phase 4.1 — verification badges, unified across the
// personal (user-attached) and business (business-attached) directories.
export const BADGE_TYPE_VALUES = ['email', 'phone', 'linkedin', 'license', 'business'] as const;
export const badgeTypeEnum = pgEnum('badge_type', BADGE_TYPE_VALUES);
export const VERIFIED_BY_METHOD_VALUES = ['auto', 'admin'] as const;
export const verifiedByMethodEnum = pgEnum('verified_by_method', VERIFIED_BY_METHOD_VALUES);

// Registration Phase 4.2 — the real business-verification workflow
// Phase 4.1's own BLOCKERS.md flagged as not yet built ("Business
// (Phase 3.1 + 4.2)"). Lives directly on `businesses` (status/notes/who/
// when) rather than only in the generic `verification_badges` table —
// that table has no room for 'pending'/'rejected' or a rejection
// reason. The `business` badge from Phase 4.1 stays as the *display*
// mechanism (kept in sync by admin.verifyBusiness), this is the richer
// workflow state behind it. See BLOCKERS.md.
// Admin Panel V2 Phase 1A — 'suspended' added (additive) for taking
// down an already-verified business (policy violation, complaint,
// etc.) without re-running the pending approve/reject request flow.
// See admin.setBusinessSuspension.
export const BUSINESS_VERIFICATION_STATUS_VALUES = ['unverified', 'pending', 'verified', 'rejected', 'suspended'] as const;
export const businessVerificationStatusEnum = pgEnum('business_verification_status', BUSINESS_VERIFICATION_STATUS_VALUES);

// Registration Phase 4.3 — compliance audits. pii_protection/
// contact_accuracy run against a member; license_current/business_hours
// run against a business (see admin.ts's runComplianceAudit for the
// exact pass/fail logic per type).
export const COMPLIANCE_CHECK_TYPE_VALUES = ['pii_protection', 'contact_accuracy', 'license_current', 'business_hours'] as const;
export const complianceCheckTypeEnum = pgEnum('compliance_check_type', COMPLIANCE_CHECK_TYPE_VALUES);
export const COMPLIANCE_STATUS_VALUES = ['pass', 'fail'] as const;
export const complianceStatusEnum = pgEnum('compliance_status', COMPLIANCE_STATUS_VALUES);

// Matches the legacy Job.js Mongoose enums + jobs.html's filter/post-job
// form <select> options exactly (verified against the live source, not
// guessed — see BLOCKERS.md Phase 5).
export const JOB_TYPE_VALUES = [
  'full_time',
  'part_time',
  'contract',
  'internship',
  'freelance',
  'other',
] as const;
export const jobTypeEnum = pgEnum('job_type', JOB_TYPE_VALUES);

export const JOB_REMOTE_VALUES = ['onsite', 'hybrid', 'remote'] as const;
export const jobRemoteEnum = pgEnum('job_remote', JOB_REMOTE_VALUES);

export const JOB_EXPERIENCE_LEVEL_VALUES = ['entry', 'mid', 'senior', 'executive', 'any'] as const;
export const jobExperienceLevelEnum = pgEnum('job_experience_level', JOB_EXPERIENCE_LEVEL_VALUES);

export const jobSalaryPeriodEnum = pgEnum('job_salary_period', ['hour', 'month', 'year']);
export const jobApplyMethodEnum = pgEnum('job_apply_method', ['internal', 'email', 'external_url']);
export const jobStatusEnum = pgEnum('job_status', ['draft', 'published', 'closed', 'expired']);

// No legacy source exists for this one — the old site was fully removed
// from the VPS before this feature was built (see BLOCKERS.md). Field
// list confirmed directly with the user instead of guessed.
export const LLH_STATUS_VALUES = ['pending', 'contacted', 'completed'] as const;
export const llhStatusEnum = pgEnum('llh_status', LLH_STATUS_VALUES);
// llhGenderEnum removed 2026-07-10 — gender dropped from the corrected
// 5-field requirement (see BLOCKERS.md).

// No legacy source exists (old MongoDB permanently deleted) — genuinely
// new domain, categories picked rather than ported. 'jobs-services' from
// the original brief was split: dedicated job postings already have their
// own structured board (/jobs, with company/salary/apply-method fields
// classifieds doesn't have), so a full jobs category here would just
// compete with it. 'services' alone still covers the classic classifieds
// use case a structured job board doesn't fit — one-off gigs, tutoring,
// domestic help, home services. See BLOCKERS.md.
export const CLASSIFIED_CATEGORY_VALUES = ['for-sale', 'wanted', 'rent', 'services', 'other'] as const;
export const classifiedCategoryEnum = pgEnum('classified_category', CLASSIFIED_CATEGORY_VALUES);

export const CLASSIFIED_STATUS_VALUES = ['active', 'expired', 'sold'] as const;
export const classifiedStatusEnum = pgEnum('classified_status', CLASSIFIED_STATUS_VALUES);

// Added for Classifieds Phase 3's "condition enum (new/used/refurbished)"
// filter — the filter needs the data to actually exist on listings, so
// this is a genuinely new column, not just new filter UI. Defaults to
// 'used' (not nullable) since that's the common case for a secondhand
// community classifieds board, and a nullable "unknown" condition would
// just be a fourth de facto value the filter UI would have to handle
// anyway. See BLOCKERS.md.
export const CLASSIFIED_CONDITION_VALUES = ['new', 'used', 'refurbished'] as const;
export const classifiedConditionEnum = pgEnum('classified_condition', CLASSIFIED_CONDITION_VALUES);

// Classifieds Phase 5 — saved-search alert cadence.
export const ALERT_FREQUENCY_VALUES = ['daily', 'weekly'] as const;
export const alertFrequencyEnum = pgEnum('alert_frequency', ALERT_FREQUENCY_VALUES);

// Registration Phase 4.4 — document vault. Separate from Phase 3.1's
// businessDocumentTypeEnum (license/certificate/registration only, and
// businesses-only) — the vault spans both members and businesses and adds
// 'other' since a member's own vault (passport copy, Emirates ID, etc.)
// doesn't fit the business-license-oriented 3-value set.
export const DOCUMENT_VAULT_TYPE_VALUES = ['license', 'certificate', 'registration', 'other'] as const;
export const documentVaultTypeEnum = pgEnum('document_vault_type', DOCUMENT_VAULT_TYPE_VALUES);

// Registration Phase 6.4 — social media links, shared by members and
// businesses. Task 1's own enum list (6 values) is wider than the
// brief's own title ("Instagram, Facebook, TikTok, LinkedIn") — followed
// the literal, more specific task 1 list rather than the shorter title.
export const SOCIAL_PLATFORM_VALUES = ['instagram', 'facebook', 'tiktok', 'linkedin', 'twitter', 'youtube'] as const;
export const socialPlatformEnum = pgEnum('social_platform', SOCIAL_PLATFORM_VALUES);

// Registration Phase 8.5 — re-engagement email automation. 'verify_phone'
// is part of this migration's own literal 3-value spec even though no
// campaign sender for it exists yet this phase (only 'welcome' and
// 'profile_incomplete' are actually sent) — see BLOCKERS.md.
// Profile Enhancement Phase 1.3 task 5 adds 'skill_recommendations';
// Phase 1.4 task 5 adds the 3 profile-strength milestone types (one
// value per threshold rather than a single type with a "which
// milestone" payload elsewhere, so "has this member already been
// notified for 75%" is a plain indexed lookup) — additive, same
// pattern as every prior addition to this list.
export const EMAIL_CAMPAIGN_TYPE_VALUES = [
  'welcome',
  'profile_incomplete',
  'verify_phone',
  'skill_recommendations',
  'profile_strength_50',
  'profile_strength_75',
  'profile_strength_90',
  // Profile Enhancement Phase 1.5 task 5 — the churn-risk re-engagement
  // nudge, additive.
  'reengagement_churn_risk',
] as const;
export const emailCampaignTypeEnum = pgEnum('email_campaign_type', EMAIL_CAMPAIGN_TYPE_VALUES);

// Profile Enhancement Phase 1.5 task 1's own literal 3-value spec.
export const CHURN_RISK_VALUES = ['low', 'medium', 'high'] as const;
export const churnRiskEnum = pgEnum('churn_risk', CHURN_RISK_VALUES);

// Classifieds Phase 9.2 — transaction history. 'cancelled' is part of
// this migration's own literal 3-value spec even though no UI/mutation
// sets it yet this phase (only completed -> disputed is wired, via
// classifieds.markTransactionDisputed) — see BLOCKERS.md.
export const TRANSACTION_STATUS_VALUES = ['completed', 'disputed', 'cancelled'] as const;
export const transactionStatusEnum = pgEnum('transaction_status', TRANSACTION_STATUS_VALUES);

// Classifieds Phase 9.3 — fraud detection. Task 1's own literal 4-value
// list.
export const FRAUD_FLAG_TYPE_VALUES = ['new_seller_high_price', 'duplicate_photos', 'scam_keywords', 'too_many_edits'] as const;
export const fraudFlagTypeEnum = pgEnum('fraud_flag_type', FRAUD_FLAG_TYPE_VALUES);

// Business Directory Phase 1.2 — review moderation. Both are task 1's
// own literal value lists.
export const REVIEW_MODERATION_STATUS_VALUES = ['pending', 'approved', 'rejected', 'flagged'] as const;
export const reviewModerationStatusEnum = pgEnum('review_moderation_status', REVIEW_MODERATION_STATUS_VALUES);

export const REVIEW_FLAGGED_REASON_VALUES = ['spam', 'inappropriate', 'fake', 'competitor'] as const;
export const reviewFlaggedReasonEnum = pgEnum('review_flagged_reason', REVIEW_FLAGGED_REASON_VALUES);

// Business Directory Phase 2.2 — task 1's own literal 4-value list.
export const SERVICE_BOOKING_STATUS_VALUES = ['pending', 'confirmed', 'completed', 'cancelled'] as const;
export const serviceBookingStatusEnum = pgEnum('service_booking_status', SERVICE_BOOKING_STATUS_VALUES);

// Business Directory Phase 8.1 — verification tiers (Yellow Pages-style
// trust badges), layered on top of Registration Phase 4.2's own
// approve/reject `businessVerificationStatusEnum` rather than
// replacing it. That enum still tracks the pending-request workflow
// state ('unverified'/'pending'/'verified'/'rejected'); this one tracks
// the *depth* of verification once a business is in good standing —
// see src/lib/verification-level.ts for exactly how each tier is
// computed. See BLOCKERS.md.
export const BUSINESS_VERIFICATION_LEVEL_VALUES = ['unverified', 'basic', 'advanced', 'premium'] as const;
export const businessVerificationLevelEnum = pgEnum('business_verification_level', BUSINESS_VERIFICATION_LEVEL_VALUES);

// FEATURE: Verification System + Digital Badges — the 4 genuinely new
// business attributes with no existing concept anywhere in this schema
// (see business-attribute-badges.ts for the full scoping rationale).
// Distinct in kind from BUSINESS_VERIFICATION_LEVEL_VALUES above (a
// compliance/trust tier) — these are self-declared/admin-verified
// identity and recognition attributes.
export const BUSINESS_ATTRIBUTE_BADGE_VALUES = ['woman_owned', 'minority_owned', 'eco_friendly', 'award_winner'] as const;
export const businessAttributeBadgeTypeEnum = pgEnum('business_attribute_badge_type', BUSINESS_ATTRIBUTE_BADGE_VALUES);

// Business Directory Phase 8.2 -- supplier types/tags. Not a real Postgres
// enum for the column itself (task 1's own "supplier_types JSONB array" --
// these values live inside a jsonb array on `businesses`, not their own
// column), same reasoning as `businesses.ts`'s own `REVIEW_BADGE_TYPE_VALUES`
// right next to the `review_badges` jsonb column it types. Kept here in
// enums.ts rather than colocated in businesses.ts (unlike that badge
// precedent) since the register-form UI and the directory-filter UI both
// need this list independent of the businesses table's row type. Task 1's
// own literal 7-value list.
export const SUPPLIER_TYPE_VALUES = [
  'distributor',
  'wholesaler',
  'manufacturer',
  'retailer',
  'service_provider',
  'agent',
  'reseller',
] as const;
export type SupplierType = (typeof SUPPLIER_TYPE_VALUES)[number];

// Business Directory Phase 8.4 -- certificate category, for the
// category-colored borders on the new certifications grid
// (quality=blue, safety=red, environmental=green, industry_specific=
// purple, other=gray -- see certifications-grid.tsx's own CATEGORY_
// STYLES for the exact color map). Kept here in enums.ts, not
// colocated in certifications.ts, same reasoning as SUPPLIER_TYPE_
// VALUES right above it: the owner-facing add-certification form and
// the public certifications grid's filter both need this list
// independent of the certifications table's row type. Defaults to
// 'other' (NOT NULL) since Phase 8.3's existing certifications (added
// before this column existed) have no category data to backfill from.
export const CERTIFICATE_CATEGORY_VALUES = ['quality', 'safety', 'environmental', 'industry_specific', 'other'] as const;
export const certificateCategoryEnum = pgEnum('certificate_category', CERTIFICATE_CATEGORY_VALUES);
export type CertificateCategory = (typeof CERTIFICATE_CATEGORY_VALUES)[number];

// Business Directory Phase 9.1 -- B2B product catalog minimum-order-
// quantity unit. Task 1's own literal "pieces/kg/liters/etc" implies a
// closed set is expected, not enumerates one -- picked the units a UAE
// B2B wholesale supplier catalog realistically quotes MOQ in (the
// task's own worked example, "MOQ 100kg", is one of these). Kept here
// in enums.ts, not colocated in products.ts, same reasoning as
// SUPPLIER_TYPE_VALUES/CERTIFICATE_CATEGORY_VALUES right above it: both
// the owner-facing add-product form and the public product-filter UI
// need this list independent of the products table's row type. See
// BLOCKERS.md #153.
export const MOQ_UNIT_VALUES = ['pieces', 'kg', 'liters', 'meters', 'boxes', 'pallets', 'tons'] as const;
export const moqUnitEnum = pgEnum('moq_unit', MOQ_UNIT_VALUES);
export type MoqUnit = (typeof MOQ_UNIT_VALUES)[number];


// Business Directory Phase 9.2 -- quote-request urgency. Task 1's own
// literal 2-value list ('standard'/'urgent'). Kept here in enums.ts,
// not colocated in quote-requests.ts, same reasoning as MOQ_UNIT_VALUES
// right above it -- the buyer-facing request-quote modal needs this
// list independent of the quote_requests table's row type. See
// BLOCKERS.md #154.
export const QUOTE_URGENCY_VALUES = ['standard', 'urgent'] as const;
export const quoteUrgencyEnum = pgEnum('quote_urgency', QUOTE_URGENCY_VALUES);
export type QuoteUrgency = (typeof QUOTE_URGENCY_VALUES)[number];

// Business Directory Phase 10.1 -- emirate-based filtering. Not a real
// Postgres enum -- `businesses.emirate` (varchar, free text, default
// 'Abu Dhabi', see businesses.ts) already exists and stores real
// registration data that doesn't reliably match one canonical spelling,
// same reasoning that table's own `area` column is free text rather
// than a closed enum. Converting the existing NOT NULL `emirate` column
// itself to a pgEnum would need a lossy `ALTER COLUMN ... USING` cast
// against rows that may not exactly match one of these 7 spellings --
// not a clean additive migration, so this stays a plain TS list used
// only for the directory's own emirate-selector UI and for matching
// case-insensitively against the stored free text (`ilike`, never a
// strict `=`). Distinct from `UAE_AREA_VALUES` above -- that list is a
// members-only, Abu-Dhabi-emirate-only sub-area breakdown; a business
// can be based in any of the 7 real UAE emirates. See BLOCKERS.md #156.
export const UAE_EMIRATE_VALUES = [
  'Dubai',
  'Abu Dhabi',
  'Sharjah',
  'Ajman',
  'Ras Al Khaimah',
  'Fujairah',
  'Umm Al Quwain',
] as const;
export type UaeEmirate = (typeof UAE_EMIRATE_VALUES)[number];

// Business Directory Phase 11.3 -- task 5's own literal "inquiry
// source (product page vs business page vs search)" bucket. Kept here
// in enums.ts, not colocated in inquiries.ts, same reasoning as
// `QUOTE_URGENCY_VALUES`/`SUPPLIER_TYPE_VALUES` right above it: the
// public-facing `InquiryButton` (passing which page it was opened
// from) needs this list independent of the `inquiries` table's own row
// type.
export const INQUIRY_SOURCE_VALUES = ['business_page', 'product_page', 'search'] as const;
export const inquirySourceEnum = pgEnum('inquiry_source', INQUIRY_SOURCE_VALUES);
export type InquirySource = (typeof INQUIRY_SOURCE_VALUES)[number];

// FEATURE: Business Analytics Dashboard — the real "conversion" signal
// this app can honestly support: the business owner marking what
// actually happened with an inquiry, not an automated guess. Backs a
// real conversion rate (won / total in range) instead of the literal
// brief's own `lead_conversion_tracking` table, which had no real
// source of truth for `converted`/`conversionValue` anywhere — nothing
// in this app can observe a UAE business's real-world sale.
export const INQUIRY_OUTCOME_VALUES = ['pending', 'contacted', 'won', 'lost'] as const;
export const inquiryOutcomeEnum = pgEnum('inquiry_outcome', INQUIRY_OUTCOME_VALUES);

// Business Directory Phase 12.1 -- task 1's own literal 3-value list.
// Kept here in enums.ts, not colocated in featured-businesses.ts, same
// reasoning as `INQUIRY_SOURCE_VALUES` right above it: the admin
// create form's type selector needs this list independent of the
// `featured_businesses` table's own row type.
export const FEATURED_TYPE_VALUES = ['directory_homepage', 'category_page', 'search_results'] as const;
export const featuredTypeEnum = pgEnum('featured_type', FEATURED_TYPE_VALUES);
export type FeaturedType = (typeof FEATURED_TYPE_VALUES)[number];

// SEO Phase 4.2 -- Google Business Profile connection status, per
// business_google_profile row. See that table's own comment
// (business-google-profile.ts) and BLOCKERS.md for the full "no real
// Google Business Profile API access yet" reconciliation this feature
// is built under.
//   - not_connected: no OAuth handshake ever completed for this
//     business (the default/only real state in every environment right
//     now, since GOOGLE_BUSINESS_PROFILE_ENABLED is unset everywhere).
//   - connected: a real OAuth token pair is on file and the last sync
//     attempt (if any) succeeded.
//   - sync_failed: was connected, but the most recent
//     syncToGoogleMyBusiness attempt errored (token expired/revoked,
//     Google API error, etc.) -- distinct from not_connected because
//     the tokens/gmbLocationId are still on file and a retry can
//     succeed without redoing the OAuth handshake.
export const GMB_SYNC_STATUS_VALUES = ['not_connected', 'connected', 'sync_failed'] as const;
export const gmbSyncStatusEnum = pgEnum('gmb_sync_status', GMB_SYNC_STATUS_VALUES);
export type GmbSyncStatus = (typeof GMB_SYNC_STATUS_VALUES)[number];

// Profile Enhancement Phase 2.4 — personality quiz. Task 1's own literal
// 5-value work_style list, in the order src/lib/personality/scoring.ts
// uses as its deterministic tie-break priority when two work styles tie
// on answer count (see that file's own comment).
export const WORK_STYLE_VALUES = ['leader', 'collaborator', 'innovator', 'analyst', 'supporter'] as const;
export const workStyleEnum = pgEnum('work_style', WORK_STYLE_VALUES);

// Task 1's own literal 4-value communication_style list, same
// tie-break-priority-by-declared-order reasoning as WORK_STYLE_VALUES.
export const COMMUNICATION_STYLE_VALUES = ['direct', 'diplomatic', 'analytical', 'expressive'] as const;
export const communicationStyleEnum = pgEnum('communication_style', COMMUNICATION_STYLE_VALUES);

// Profile Enhancement Phase 2.5 — career timeline. Task 1's own literal
// 5-value list.
export const TIMELINE_ENTRY_TYPE_VALUES = ['job', 'education', 'certification', 'award', 'volunteer'] as const;
export const timelineEntryTypeEnum = pgEnum('timeline_entry_type', TIMELINE_ENTRY_TYPE_VALUES);

// Profile Enhancement Phase 2.6 — achievements/badges. Task 1's own
// literal 4-value category list and 4-value tier list. Named
// `badge_category`/`badge_tier` (not `badge_type`, which already exists
// for the unrelated Registration Phase 4.1 verification-badges system —
// a different feature this phase deliberately doesn't touch or unify
// with, see BLOCKERS.md).
export const BADGE_CATEGORY_VALUES = ['identity', 'professional', 'community', 'engagement'] as const;
export const badgeCategoryEnum = pgEnum('badge_category', BADGE_CATEGORY_VALUES);
export const BADGE_TIER_VALUES = ['bronze', 'silver', 'gold', 'platinum'] as const;
export const badgeTierEnum = pgEnum('badge_tier', BADGE_TIER_VALUES);


// Hyper-Personalization Phase 3.1 — recommendation engine. Task 1's own
// literal 4-value type list.
export const RECOMMENDATION_TYPE_VALUES = ['job', 'business', 'connection', 'event'] as const;
export const recommendationTypeEnum = pgEnum('recommendation_type', RECOMMENDATION_TYPE_VALUES);

// Hyper-Personalization Phase 3.2 -- advanced member search's
// kerala_district multi-select. Not a real Postgres enum -- `members.
// keralaDistrict` (varchar, free text, see members.ts) already exists
// and stores real member-entered data ("Kollam" vs "kollam" vs stray
// whitespace), same reasoning UAE_EMIRATE_VALUES right above uses for
// `businesses.emirate`. This plain TS list (the 14 official Kerala
// districts) only backs the search UI's multi-select options and is
// matched case-insensitively (`ilike`, never a strict `=`) against the
// stored free text, not used as the column's own type.
export const KERALA_DISTRICT_VALUES = [
  'Thiruvananthapuram',
  'Kollam',
  'Pathanamthitta',
  'Alappuzha',
  'Kottayam',
  'Idukki',
  'Ernakulam',
  'Thrissur',
  'Palakkad',
  'Malappuram',
  'Kozhikode',
  'Wayanad',
  'Kannur',
  'Kasaragod',
] as const;

// Hyper-Personalization Phase 3.3 — personalized feed. Task 1's own
// literal 6-value item_type list. Two of these ('post'/'announcement')
// are both sourced from the same `posts` table (task 5's own tab list
// only names "Posts," and this schema's only content-post concept is
// `posts.category` — 'announcements' is one of its existing values, see
// postCategoryEnum above); kept as two distinct feed_items types rather
// than collapsed into one so a member's feed can score/reason about
// "this is announcements-category" separately from "this is a general
// post," matching the task's own explicit enum literally.
export const FEED_ITEM_TYPE_VALUES = ['job', 'business', 'event', 'post', 'classified', 'announcement'] as const;
export const feedItemTypeEnum = pgEnum('feed_item_type', FEED_ITEM_TYPE_VALUES);

// Advanced Security Phase 4.1 — task 1's own literal 4-value type list
// for `verification_requests`. Distinct from Registration Phase 4.1's
// `badge_type` (email/phone/linkedin/license/business, which verifies a
// person or a business for directory display) and Business Directory
// Phase 8.1's `business_verification_level` (unverified/basic/advanced/
// premium, business-only tiers) — this one tracks a *member's own
// identity* verification depth (see src/lib/member-verification-level.ts).
// 'email'/'phone' are kept in the enum for schema completeness matching
// the task's literal list, but verification.submitRequest only accepts
// 'document'/'professional' — email/phone are already fully automatic via
// Better Auth (emailVerified) and the existing phone-number OTP plugin,
// with no document to review and no admin action to take, same reasoning
// as admin.verifyBadge only handling license/business.
export const IDENTITY_VERIFICATION_TYPE_VALUES = ['email', 'phone', 'document', 'professional'] as const;
export const identityVerificationTypeEnum = pgEnum('identity_verification_type', IDENTITY_VERIFICATION_TYPE_VALUES);
// Advanced Security Phase 4, re-prompted — 'expired' added (task's own
// "verification expires after 1 year" + testing checklist's "cron marks
// expired, level downgrades"). Postgres enum additions are additive
// (ALTER TYPE ... ADD VALUE), safe alongside the "additive migrations
// only" rule.
export const IDENTITY_VERIFICATION_STATUS_VALUES = ['pending', 'approved', 'rejected', 'expired'] as const;
export const identityVerificationStatusEnum = pgEnum('identity_verification_status', IDENTITY_VERIFICATION_STATUS_VALUES);

// Advanced Security Phase 4, re-prompted — Feature 2 (LinkedIn/platform
// import).
export const PROFILE_IMPORT_STATUS_VALUES = ['pending', 'completed', 'failed'] as const;
export const profileImportStatusEnum = pgEnum('profile_import_status', PROFILE_IMPORT_STATUS_VALUES);

// Advanced Security Phase 4, re-prompted — Feature 3 (professional
// references).
export const REFERENCE_REQUEST_STATUS_VALUES = ['pending', 'submitted', 'expired'] as const;
export const referenceRequestStatusEnum = pgEnum('reference_request_status', REFERENCE_REQUEST_STATUS_VALUES);

// Advanced Security Phase 4, re-prompted — Feature 4 (trust score tiers).
export const TRUST_TIER_VALUES = ['Newcomer', 'Active', 'Trusted', 'Established', 'Ambassador'] as const;
export const trustTierEnum = pgEnum('trust_tier', TRUST_TIER_VALUES);

// Engagement Phase 5, re-prompted — Feature 3's own literal 12-value
// milestone list.
export const ACHIEVEMENT_TYPE_VALUES = [
  'profile_complete',
  'first_job_application',
  'first_endorsement',
  'first_connection',
  'connections_100',
  'verification_level_2',
  'verification_level_3',
  'trust_score_50',
  'trust_score_75',
  'trust_score_100',
  'event_attended',
  'business_listed',
  // Admin Panel V2 Phase 1A — two real gaps in the existing 12-value
  // list: posting a job listing had no milestone (only *applying* to
  // one did, via first_job_application), and neither did writing a
  // review. Additive, same one-time-only unique(memberId, type)
  // semantics as every other value here.
  'job_posted',
  'first_review_written',
] as const;
export const achievementTypeEnum = pgEnum('achievement_type', ACHIEVEMENT_TYPE_VALUES);

// Engagement Phase 5, re-prompted — Feature 4's own literal 7-value
// notification type list. 'review' added in Animations & Real-time
// Phase 1 — the one notification type the brief named ("new review on
// a business") that this enum genuinely didn't cover yet; additive
// value only, the 7 original values are untouched. See BLOCKERS.md #244.
export const NOTIFICATION_TYPE_VALUES = ['endorsement', 'profile_view', 'recommendation', 'message', 'job_match', 'event', 'achievement', 'review'] as const;
export const notificationTypeEnum = pgEnum('notification_type', NOTIFICATION_TYPE_VALUES);

// Advanced Professional Registration Form — task's own Step 1 role
// selection. Genuinely new; nothing on `members` categorized this
// before (the closest existing concept, `careerLevel`, is a seniority
// tier within a role, not the role itself — both are kept, not merged).
export const PROFESSIONAL_ROLE_VALUES = ['job_seeker', 'freelancer', 'business_owner', 'educator', 'recruiter'] as const;
export const professionalRoleEnum = pgEnum('professional_role', PROFESSIONAL_ROLE_VALUES);

// Same task, Step 1's freelancer-only sub-role ("Service type"). Only
// meaningful when professionalRole = 'freelancer' — nullable for every
// other role, not enforced by a CHECK constraint (same "conditional
// field, no DB-level gate" posture as businesses.ts's own
// `bulkOrderMinQuantity` next to `bulkOrderCapable`).
export const FREELANCE_SERVICE_TYPE_VALUES = ['coding', 'design', 'writing', 'consulting', 'other'] as const;
export const freelanceServiceTypeEnum = pgEnum('freelance_service_type', FREELANCE_SERVICE_TYPE_VALUES);

// Same task, Step 3's "Current status" radio. Distinct from the
// existing `uaeArea` (which area a member is actually in) — this is
// whether they'd consider relocating/remote work, a job-matching signal
// `uaeArea` alone can't express.
export const RELOCATION_PREFERENCE_VALUES = ['local', 'open_to_relocate', 'remote_only'] as const;
export const relocationPreferenceEnum = pgEnum('relocation_preference', RELOCATION_PREFERENCE_VALUES);

// Same task, Step 6's "Notice period" dropdown.
export const NOTICE_PERIOD_VALUES = ['immediately', 'two_weeks', 'one_month', 'three_months'] as const;
export const noticePeriodEnum = pgEnum('notice_period', NOTICE_PERIOD_VALUES);

// Admin Panel Upgrade — newsletter/broadcast campaigns, distinct from the
// existing `email_campaign_type` enum (Registration Phase 8.5), which
// tags automated per-user lifecycle emails (welcome/reminder/milestone).
// A newsletter campaign is a one-off admin-authored broadcast to the
// `newsletter_subscribers` list, not a triggered lifecycle email — no
// value overlap with the existing enum is intended.
export const NEWSLETTER_CAMPAIGN_STATUS_VALUES = ['draft', 'sending', 'sent'] as const;
export const newsletterCampaignStatusEnum = pgEnum('newsletter_campaign_status', NEWSLETTER_CAMPAIGN_STATUS_VALUES);

// Admin Panel Upgrade — generic settings groupings for /admin/settings,
// used only for UI sectioning (no per-category validation at the DB
// layer — each setting's own reader validates/parses its value).
export const SETTING_CATEGORY_VALUES = ['site_config', 'feature_flag', 'rate_limit', 'email_template'] as const;
export const settingCategoryEnum = pgEnum('setting_category', SETTING_CATEGORY_VALUES);

// Dynamic Profession/Role Management — task's own literal 6-value list
// for the new admin-managed `professions` catalog. Deliberately a
// *different* enum from the pre-existing `PROFESSIONAL_ROLE_VALUES`
// above (job_seeker/freelancer/business_owner/educator/recruiter, no
// 'other') even though the two overlap a lot: `professionalRole` is the
// Advanced Professional Registration Form's Step 1 account-type field —
// a single value directly on `members`, wired into career-level/
// freelance-service-type sub-pickers and downstream job-matching logic
// elsewhere in this schema. `professions.category` groups this task's
// own separate, admin-curated list of specific profession/job-title
// entries (e.g. "Restaurant" under 'business', "Teacher" under
// 'educator') shown as an additional, optional picker — not a
// replacement for the account-type field. See BLOCKERS.md for the full
// reconciliation.
export const PROFESSION_CATEGORY_VALUES = ['job_seeker', 'freelancer', 'business', 'educator', 'recruiter', 'other'] as const;
export const professionCategoryEnum = pgEnum('profession_category', PROFESSION_CATEGORY_VALUES);

// Business Registration Steps 5-7 — Step 5's "Designation (dropdown:
// Owner, Co-owner, Manager, Director, Other)," task's own literal
// 5-value list.
export const BUSINESS_OWNER_DESIGNATION_VALUES = ['owner', 'co_owner', 'manager', 'director', 'other'] as const;
export const businessOwnerDesignationEnum = pgEnum('business_owner_designation', BUSINESS_OWNER_DESIGNATION_VALUES);

// Business Registration Steps 5-7 — Step 6's "Price Range: radio
// buttons, Budget($)/Mid($$)/Upscale($$$)/Luxury($$$$)." Distinct from
// `businesses.getPriceRange` (SEO Phase 2.1) — that's a computed
// min/max AED aggregate over a business's own *active* products, never
// stored; this is the owner's own self-declared budget tier, a
// separate concept with no product-catalog dependency (a services-only
// business with no `products` rows at all can still declare itself
// "$$$"). Kept here in enums.ts, not colocated in businesses.ts, same
// reasoning as `UAE_EMIRATE_VALUES`/`SUPPLIER_TYPE_VALUES` right above
// it — the owner-facing radio-button UI needs this list independent of
// the businesses table's own row type.
export const PRICE_TIER_VALUES = ['budget', 'mid', 'upscale', 'luxury'] as const;
export const priceTierEnum = pgEnum('price_tier', PRICE_TIER_VALUES);
export type PriceTier = (typeof PRICE_TIER_VALUES)[number];
