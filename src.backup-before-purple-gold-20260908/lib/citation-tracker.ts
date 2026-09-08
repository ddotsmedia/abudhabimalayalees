import type { CitationStatus } from '@/server/db/schema/business-citations';

// SEO Phase 7.7 — citation building. Local-SEO "citations" are
// mentions of a business's Name/Address/Phone on other real, well-
// known sites; more consistent real citations is a genuine local
// ranking signal. Every URL below was checked live before being
// included (real domain, resolves, is the actual business-facing page
// it claims to be) — nothing here is a guessed/fabricated deep link.
//
// Deliberately excludes several directories this brief's own literal
// list names, because they aren't real, honest fits for this app's
// actual UAE community-business audience:
//   - Dubizzle: a classifieds/marketplace competitor to this app's own
//     Classifieds section, not a local-SEO citation directory.
//   - Crunchbase: startup funding/cap-table data, not a local business
//     directory — irrelevant to a community directory of restaurants,
//     salons, grocers, etc.
//   - ZocDoc: US-only healthcare booking, not available/relevant in
//     the UAE at all.
//   - BBB (Better Business Bureau): accredits only US/Canada-based
//     businesses — structurally not applicable to a UAE business no
//     matter how reputable.
// See BLOCKERS.md for the fuller reasoning.
export type CitationBusinessInput = {
  name: string;
  address: string | null;
  area: string | null;
  emirate: string;
  gmbUrl: string | null;
};

export type CitationCategory = 'maps' | 'social' | 'review';

export type CitationDirectory = {
  key: string;
  name: string;
  category: CitationCategory;
  description: string;
  // A real, verified deep link a visitor could plausibly use to find
  // (or start finding) this exact business — null when no reliable
  // public, pre-login search URL exists for the platform (e.g.
  // Instagram/TikTok search requires an authenticated session), in
  // which case `submitUrl` is the only real link offered.
  buildSearchUrl: (business: CitationBusinessInput) => string | null;
  // Real, verified URL for creating/claiming/managing a listing on
  // this platform. Never a guessed URL — see this file's own header.
  submitUrl: string;
};

function buildQuery(business: CitationBusinessInput): string {
  return [business.name, business.address, business.area, business.emirate, 'UAE'].filter(Boolean).join(', ');
}

// The one real, key-free Google Maps search URL format (Google's own
// documented Maps URLs API — `google.com/maps/search/?api=1&query=`),
// same fallback `contact-card.tsx`'s own `mapEmbedSrc` already uses for
// the embed, reused here (not reimplemented) for the citation link and
// for `resolveGmbLink` below.
export function buildGmbSearchUrl(business: CitationBusinessInput): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(buildQuery(business))}`;
}

// SEO Phase 7.7 task 3 — "View on Google Maps" button + QR. Prefers the
// owner's own real, manually-pasted `businesses.gmbUrl` (their actual
// listing link) when set; falls back to a real name+address search URL
// otherwise — never a fabricated direct listing link when one hasn't
// been provided.
export function resolveGmbLink(business: CitationBusinessInput): { url: string; isOwnerSet: boolean } {
  if (business.gmbUrl) return { url: business.gmbUrl, isOwnerSet: true };
  return { url: buildGmbSearchUrl(business), isOwnerSet: false };
}

export const CITATION_DIRECTORIES: CitationDirectory[] = [
  {
    key: 'google_maps',
    name: 'Google Maps / Business Profile',
    category: 'maps',
    description: 'The single most important local-SEO citation. Uses your saved Google Maps link above once set, otherwise a name + address search.',
    buildSearchUrl: (b) => resolveGmbLink(b).url,
    submitUrl: 'https://www.google.com/business/',
  },
  {
    key: 'apple_maps',
    name: 'Apple Maps',
    category: 'maps',
    description: 'Apple’s own documented maps.apple.com URL scheme — no API key needed.',
    buildSearchUrl: (b) => `https://maps.apple.com/?q=${encodeURIComponent(b.name)}&address=${encodeURIComponent([b.address, b.area, b.emirate].filter(Boolean).join(', '))}`,
    submitUrl: 'https://businessconnect.apple.com/',
  },
  {
    key: 'yandex_maps',
    name: 'Yandex Maps',
    category: 'maps',
    description: 'Popular with Russian/CIS visitors to the UAE.',
    buildSearchUrl: (b) => `https://yandex.com/maps/?text=${encodeURIComponent(buildQuery(b))}`,
    submitUrl: 'https://yandex.com/sprav/',
  },
  {
    key: 'waze',
    name: 'Waze',
    category: 'maps',
    description: 'Widely used for driving directions in the UAE. Waze sources place data from community map edits and Google — there is no separate self-serve business-claim tool the way Google/Apple/Yandex each have.',
    buildSearchUrl: (b) => `https://www.waze.com/ul?q=${encodeURIComponent(buildQuery(b))}&navigate=yes`,
    submitUrl: 'https://www.waze.com/live-map',
  },
  {
    key: 'facebook',
    name: 'Facebook Business Page',
    category: 'social',
    description: 'Create or find your Facebook business page.',
    buildSearchUrl: (b) => `https://www.facebook.com/search/pages/?q=${encodeURIComponent(b.name)}`,
    submitUrl: 'https://www.facebook.com/pages/create',
  },
  {
    key: 'instagram',
    name: 'Instagram Business',
    category: 'social',
    description: 'Instagram has no public, pre-login business-search URL — create/convert your Business account via the guide below, then paste your own profile URL once you have one.',
    buildSearchUrl: () => null,
    submitUrl: 'https://www.facebook.com/business/instagram/getting-started',
  },
  {
    key: 'linkedin',
    name: 'LinkedIn Company Page',
    category: 'social',
    description: 'Useful for B2B suppliers/service businesses.',
    buildSearchUrl: (b) => `https://www.linkedin.com/search/results/companies/?keywords=${encodeURIComponent(b.name)}`,
    submitUrl: 'https://www.linkedin.com/company/setup/new/',
  },
  {
    key: 'tiktok',
    name: 'TikTok Business',
    category: 'social',
    description: 'No public, pre-login business-search URL exists — the link below is TikTok’s own Business getting-started page.',
    buildSearchUrl: () => null,
    submitUrl: 'https://www.tiktok.com/business/en',
  },
  {
    key: 'yelp',
    name: 'Yelp',
    category: 'review',
    description: 'Review-driven directory, growing international coverage.',
    buildSearchUrl: (b) => `https://www.yelp.com/search?find_desc=${encodeURIComponent(b.name)}&find_loc=${encodeURIComponent([b.area, b.emirate].filter(Boolean).join(', ') || 'UAE')}`,
    submitUrl: 'https://business.yelp.com/',
  },
  {
    key: 'tripadvisor',
    name: 'TripAdvisor',
    category: 'review',
    description: 'Especially relevant for restaurants, travel, and hospitality businesses.',
    buildSearchUrl: (b) => `https://www.tripadvisor.com/Search?q=${encodeURIComponent(b.name)}`,
    submitUrl: 'https://www.tripadvisor.com/Owners',
  },
  {
    key: 'yellowpages_uae',
    name: 'Yellow Pages UAE',
    category: 'review',
    description: 'Free UAE-specific business directory (yellowpages-uae.com). No verified name-search deep link exists for this site — use the free listing page to add your business, then browse/search manually.',
    buildSearchUrl: () => null,
    submitUrl: 'https://www.yellowpages-uae.com/pages/advertise-with-us',
  },
];

export type CitationRow = {
  key: string;
  name: string;
  category: CitationCategory;
  description: string;
  searchUrl: string | null;
  submitUrl: string;
  status: CitationStatus;
  listingUrl: string | null;
  submittedAt: Date | null;
  lastVerifiedAt: Date | null;
  notes: string | null;
};

export type PersistedCitation = {
  directoryKey: string;
  status: CitationStatus;
  listingUrl: string | null;
  submittedAt: Date | null;
  lastVerifiedAt: Date | null;
  notes: string | null;
};

// Merges the static directory catalog above with whatever real
// per-business status rows exist in `business_citations` (see that
// table's own header comment on why rows are created lazily, only for
// directories an owner/admin has actually touched, rather than
// pre-seeded for all 11 x every business).
export function buildCitationRows(business: CitationBusinessInput, persisted: PersistedCitation[]): CitationRow[] {
  const byKey = new Map(persisted.map((p) => [p.directoryKey, p]));
  return CITATION_DIRECTORIES.map((dir) => {
    const p = byKey.get(dir.key);
    return {
      key: dir.key,
      name: dir.name,
      category: dir.category,
      description: dir.description,
      searchUrl: dir.buildSearchUrl(business),
      submitUrl: dir.submitUrl,
      status: p?.status ?? 'not_submitted',
      listingUrl: p?.listingUrl ?? null,
      submittedAt: p?.submittedAt ?? null,
      lastVerifiedAt: p?.lastVerifiedAt ?? null,
      notes: p?.notes ?? null,
    };
  });
}
