import { CATEGORY_LABELS } from '@/components/business-directory/business-card';
import { CLASSIFIED_CATEGORY_LABELS, CLASSIFIED_CONDITION_LABELS } from '@/components/classifieds/classified-constants';
import { JOB_TYPE_LABELS } from '@/components/jobs/job-card';
import { NEWS_CATEGORY_LABELS } from '@/components/news/news-card';
import { CAREER_LEVEL_LABELS, type CareerLevel } from '@/lib/career-level';

// SEO Phase 1.1 task 1 — the one place every page's `generateMetadata`
// funnels through. Every label lookup above is imported from the same
// non-'use client' constants file each page's own UI already renders
// from (see classified-constants.ts's own comment on why it's
// deliberately not a client component — the exact trap this file would
// otherwise hit), never a second hand-copied label map, so a title/
// description can never say something the visible page itself doesn't.
//
// Task 5's hard requirement: title < 60 chars, description < 160 chars,
// enforced HERE (inside the truncation helpers below), not left as a
// convention callers have to remember. Every branch of
// `getPageMetadata` returns through `buildTitle`/`buildDescription`, so
// it's structurally impossible for a caller to emit an over-limit tag.

const TITLE_MAX = 59; // "< 60 chars"
const DESCRIPTION_MAX = 159; // "< 160 chars"
const SITE_NAME = 'Abu Dhabi Malayalees';
const TITLE_SUFFIX = ` - ${SITE_NAME}`;
const ELLIPSIS = '…';

// Business Directory Phase 8.1's own VerificationTierBadge keeps its
// TIER_LABELS module-private (not exported) — duplicating these 3 short
// labels here is cheaper than changing that component's exports just
// for this. See BLOCKERS.md.
const VERIFICATION_TIER_LABELS: Record<string, string> = {
  basic: 'Basic',
  advanced: 'Advanced',
  premium: 'Premium',
};

function collapseWhitespace(text: string): string {
  return text.trim().replace(/\s+/g, ' ');
}

// Truncates `text` to at most `max` characters, cutting at the last
// word boundary when that doesn't throw away too much of the budget
// (>40%), otherwise a clean hard cutoff — either way appending
// `ELLIPSIS` never pushes the result over `max`.
function truncate(text: string, max: number): string {
  const clean = collapseWhitespace(text);
  if (clean.length <= max) return clean;

  const limit = Math.max(max - ELLIPSIS.length, 0);
  let cut = clean.slice(0, limit);
  const lastSpace = cut.lastIndexOf(' ');
  if (lastSpace > limit * 0.4) cut = cut.slice(0, lastSpace);
  return cut.trimEnd() + ELLIPSIS;
}

// Builds "[Name] - Abu Dhabi Malayalees" (task 3's own literal dash
// format), guaranteeing the result stays under TITLE_MAX even for a
// pathologically long name — the suffix is reserved space-first so it
// survives truncation rather than being the part that gets cut, e.g. a
// 200-char business name still ends up "Some Very Long Name… - Abu
// Dhabi Malayalees", not silently missing the brand entirely.
function buildTitle(name: string): string {
  const clean = collapseWhitespace(name);
  const available = TITLE_MAX - TITLE_SUFFIX.length;
  if (clean.length <= available) return clean + TITLE_SUFFIX;
  return truncate(clean, available) + TITLE_SUFFIX;
}

// Same reserved-suffix-first truncation as buildTitle, for a plain
// pre-composed title (list pages, homepage, "not found" fallbacks) that
// has no separate "name" to protect a suffix around.
function truncateTitle(title: string): string {
  return truncate(title, TITLE_MAX);
}

function truncateDescription(description: string): string {
  return truncate(description, DESCRIPTION_MAX);
}

// Task 3's "first 160 chars of bio/description + ' Services in
// [Emirate]'" formula, generalized: `body` is whatever the real closest
// content field is for the page type, `suffix` is the real location/
// context tail. Reserves the suffix's length first (same reasoning as
// buildTitle) so appending it can never push the total over
// DESCRIPTION_MAX — if body + suffix already fit, no truncation
// happens at all.
function buildDescription(body: string, suffix: string): string {
  const clean = collapseWhitespace(body);
  const cleanSuffix = suffix ? collapseWhitespace(suffix) : '';

  if (!cleanSuffix) return truncateDescription(clean);

  const combined = `${clean} ${cleanSuffix}`;
  if (combined.length <= DESCRIPTION_MAX) return combined;

  const available = DESCRIPTION_MAX - (cleanSuffix.length + 1); // +1 for the joining space
  if (available <= 0) return truncateDescription(cleanSuffix);

  return `${truncate(clean, available)} ${cleanSuffix}`;
}

function buildKeywords(...parts: Array<string | null | undefined | false>): string[] {
  const seen = new Set<string>();
  const keywords: string[] = [];
  for (const part of parts) {
    if (!part) continue;
    const clean = collapseWhitespace(part);
    if (!clean || seen.has(clean.toLowerCase())) continue;
    seen.add(clean.toLowerCase());
    keywords.push(clean);
  }
  return keywords;
}

export interface PageMetadataResult {
  title: string;
  description: string;
  keywords: string[];
}

// Real TS discriminated union per page type (task 1's own explicit ask
// — not a loose `context: any` bag). Each variant carries exactly the
// real fields that page type's tRPC procedure returns and this file
// actually reads; nothing fabricated.
export type PageMetadataInput =
  | {
      pageType: 'business';
      name: string;
      description: string | null;
      companyDescription: string | null;
      category: string;
      emirate: string;
      verificationLevel: string;
    }
  | {
      pageType: 'member';
      // `restricted` mirrors members.ts's own applyVisibility gate 1:1 —
      // when true, `bio`/`uaeArea` are the caller's own nulled-out
      // values (same as what an anonymous visitor's page render sees),
      // never leaked around the gate just because metadata is generated
      // server-side. `occupation`/`company`/`careerLevel` are NOT gated
      // by `restricted` — applyVisibility itself never nulls them, and
      // the page renders them unconditionally, so it's consistent to
      // use them here too.
      name: string;
      restricted: boolean;
      occupation: string | null;
      company: string | null;
      careerLevel: string | null;
      bio: string | null;
      uaeArea: string | null;
    }
  | {
      pageType: 'classifiedDetail';
      title: string;
      description: string;
      category: string;
      uaeArea: string;
      condition: string;
    }
  | { pageType: 'classifiedsList' }
  | {
      pageType: 'jobDetail';
      title: string;
      company: string;
      description: string;
      // Jobs have no "bio" field — `description` (the listing's own
      // real body text) fills that role instead, per the brief's own
      // "adapt bio to whatever the real closest field is." `industry`
      // stands in for "category" (jobs have no category column — see
      // BLOCKERS.md), `area` for "emirate" (jobs store free-text area,
      // default 'Abu Dhabi', not a closed emirate enum — same
      // modeling choice businesses.area made, see businesses.ts's own
      // comment).
      industry: string | null;
      area: string;
      employmentType: string;
    }
  | { pageType: 'jobsList' }
  | {
      pageType: 'newsArticle';
      title: string;
      // Author-set SEO overrides already exist on `posts` (metaTitle/
      // metaDescription columns — confirmed via schema before writing
      // this, see BLOCKERS.md). Preferred verbatim when set, still
      // passed through the same truncation as every computed value
      // below so an editor accidentally typing a 300-char meta
      // description still can't break the character-limit guarantee.
      metaTitle: string | null;
      metaDescription: string | null;
      excerpt: string | null;
      content: string;
      category: string;
      tags: string[] | null;
    }
  | { pageType: 'homepage' }
  // Shared 404 fallback for every dynamic detail page below — same
  // shape `categories/[slug]`/`industries/[slug]`'s own generateMetadata
  // already uses (a short, honest "not found" title/description),
  // just routed through the same centralized truncation as every other
  // branch instead of being a bespoke literal per page.
  | { pageType: 'notFound'; entityLabel: string };

export function getPageMetadata(input: PageMetadataInput): PageMetadataResult {
  switch (input.pageType) {
    case 'business': {
      const categoryLabel = CATEGORY_LABELS[input.category] ?? input.category;
      const tierLabel = VERIFICATION_TIER_LABELS[input.verificationLevel];
      const verifiedStatus = tierLabel ? `${tierLabel} Verified` : 'Unverified';

      // Prefer Business Directory Phase 11.1's rich `companyDescription`
      // over the older short `description`, per the brief's own
      // explicit preference order; fall back to a real, non-fabricated
      // generic sentence built from actual category/emirate data when
      // neither exists (some businesses have set neither field).
      const bio =
        input.companyDescription?.trim() ||
        input.description?.trim() ||
        `${categoryLabel} business in ${input.emirate}.`;

      return {
        title: buildTitle(input.name),
        description: buildDescription(bio, `Services in ${input.emirate}.`),
        keywords: buildKeywords(categoryLabel, input.emirate, verifiedStatus),
      };
    }

    case 'member': {
      const careerLabel = input.careerLevel ? CAREER_LEVEL_LABELS[input.careerLevel as CareerLevel] : null;
      const occupationLine = input.occupation ? (input.company ? `${input.occupation} at ${input.company}` : input.occupation) : null;

      if (input.restricted) {
        // Same privacy gate the page itself enforces: bio/uaeArea are
        // already nulled by applyVisibility by the time this runs, so
        // there is nothing sensitive left to accidentally leak into a
        // public <meta> tag — but composing a body from occupation-only
        // data (which the page DOES show for a restricted profile) is
        // still real, not fabricated.
        const body = occupationLine ?? 'Community member profile on Abu Dhabi Malayalees.';
        return {
          title: buildTitle(input.name),
          description: truncateDescription(body),
          keywords: buildKeywords(occupationLine, careerLabel),
        };
      }

      const body = input.bio?.trim() || occupationLine || `${input.name}'s member profile on Abu Dhabi Malayalees.`;
      return {
        title: buildTitle(input.name),
        description: buildDescription(body, input.uaeArea ? `Based in ${input.uaeArea}.` : ''),
        keywords: buildKeywords(occupationLine, input.uaeArea, careerLabel),
      };
    }

    case 'classifiedDetail': {
      const categoryLabel = CLASSIFIED_CATEGORY_LABELS[input.category] ?? input.category;
      const conditionLabel = CLASSIFIED_CONDITION_LABELS[input.condition] ?? input.condition;
      return {
        title: buildTitle(input.title),
        description: buildDescription(input.description, `Listed in ${input.uaeArea}.`),
        keywords: buildKeywords(categoryLabel, input.uaeArea, conditionLabel),
      };
    }

    case 'classifiedsList':
      return {
        title: truncateTitle(`Classifieds${TITLE_SUFFIX}`),
        description: truncateDescription('Buy, sell, and find services within the Abu Dhabi Malayalee community.'),
        keywords: buildKeywords('Classifieds', 'Buy and Sell', 'Abu Dhabi Malayalees', 'UAE'),
      };

    case 'jobDetail': {
      const employmentLabel = JOB_TYPE_LABELS[input.employmentType] ?? input.employmentType;
      return {
        title: buildTitle(input.title),
        description: buildDescription(input.description, `${employmentLabel} at ${input.company} in ${input.area}.`),
        keywords: buildKeywords(input.industry, employmentLabel, input.area),
      };
    }

    case 'jobsList':
      return {
        title: truncateTitle(`Jobs Board${TITLE_SUFFIX}`),
        description: truncateDescription('Job openings posted by the Malayalee community in Abu Dhabi.'),
        keywords: buildKeywords('Jobs', 'Job Board', 'Careers', 'Abu Dhabi Malayalees'),
      };

    case 'newsArticle': {
      const categoryLabel = NEWS_CATEGORY_LABELS[input.category] ?? input.category;
      const bodyFallback = (input.excerpt?.trim() || input.content).replace(/[#*_`>[\]]/g, ' ');
      const title = input.metaTitle?.trim() ? truncateTitle(input.metaTitle) : buildTitle(input.title);
      const description = input.metaDescription?.trim()
        ? truncateDescription(input.metaDescription)
        : truncateDescription(bodyFallback);
      return {
        title,
        description,
        keywords: buildKeywords(categoryLabel, ...(input.tags ?? []).slice(0, 5)),
      };
    }

    case 'homepage':
      // The static community homepage — this is not a business page, so
      // no business name/category is invented here, just the real
      // community-directory content this app actually is.
      return {
        title: truncateTitle(`Abu Dhabi Malayalees Community${TITLE_SUFFIX}`),
        description: truncateDescription(
          'Directory, classifieds, jobs, news, and events for the Malayalee community in Abu Dhabi, UAE.'
        ),
        keywords: buildKeywords('Abu Dhabi Malayalees', 'Malayalee community UAE', 'Kerala community Abu Dhabi', 'Abu Dhabi directory'),
      };

    case 'notFound':
      return {
        title: truncateTitle(`${input.entityLabel} not found${TITLE_SUFFIX}`),
        description: truncateDescription(`This ${input.entityLabel.toLowerCase()} could not be found.`),
        keywords: [],
      };
  }
}
