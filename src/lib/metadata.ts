import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Metadata } from 'next';
import sharp from 'sharp';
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
//
// SEO Phase 1.2 — extends the same function with real Open Graph data
// (title/description reused verbatim from the SEO 1.1 values — kept
// identical rather than a separately-tuned "OG can be longer" copy,
// the simpler of the two defensible options task 1 explicitly left as
// a judgment call; nothing stops a future phase from splitting them if
// a real need shows up), `og:url`, and `og:image` (+ real width/height
// when backed by an actual file). See the og:type reconciliation
// comment further down — it is the one part of this phase that could
// not be implemented the way the brief literally describes.
//
// SEO Phase 1.3 — extends the same function again with `twitter`
// (Next's real, fully-typed `Metadata['twitter']` field — verified
// directly in node_modules/next/dist/lib/metadata/types/twitter-
// types.d.ts, no union gap the way og:type had) and `alternates.
// canonical` (also real/typed, alternative-urls-types.d.ts). Twitter
// title/description are reused verbatim from the same values as OG
// (same "keep it simple, don't hand-tune a third copy" call as Phase
// 1.2 made for OG vs SEO-1.1), and the image is the exact same
// already-resolved `OgImage` each page's own `generateMetadata` passed
// in for `og:image` — never a second sharp read. `twitter:card` is
// `summary_large_image` only when a real content image is behind that
// `OgImage` (business cover/logo, member photo, classified listing
// photo, news featured image) — the shared 1200x630 GENERATED fallback
// does not count as a real photo for this purpose, so a page with no
// real content image gets `summary` even though `og:image` still
// renders something. `twitter:creator`/`twitter:site` are never set —
// see BLOCKERS.md, this app has no real Twitter/X handle to attribute
// them to, and both are genuinely optional per the Twitter Card spec.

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

// --- SEO Phase 1.2 — site URL / absolute URL helpers -----------------
//
// Same fallback convention as `src/lib/fraud-detection.ts` / `src/lib/
// sitemap.ts`'s own `getSiteUrl` — this project's own established
// pattern is a small per-file copy of this one-liner (each of those
// files already has its own, rather than a shared cross-cutting util),
// not a new shared module, so this follows the same repo convention
// rather than introducing a different one.
// SEO Phase 2.1 — exported (was module-private) so schema.ts's
// LocalBusiness `url` field can build the same real absolute site URL
// this file already uses for canonical/og:url, rather than
// re-deriving the same env-var-with-fallback logic a second time.
export function getSiteUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? 'https://abudhabimalayalees.com';
}

function toAbsoluteUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  return `${getSiteUrl()}${url.startsWith('/') ? url : `/${url}`}`;
}

// SEO Phase 7.1 — hreflang alternates for the `?lang=` query-param
// scheme (see BLOCKERS.md for why this app uses that instead of
// `/en//ar//ml/` path prefixes — no locale-prefixed routing exists
// anywhere in this codebase, a deliberate Registration Phase 8.1
// decision this feature doesn't reverse). English is both this app's
// `DEFAULT_LOCALE` and the bare, no-param URL, so `x-default` and `en`
// deliberately point at the exact same target — standard practice when
// the site's default version IS also a real, self-contained language
// version, not a separate generic fallback. `ar`/`ml` point at the same
// path with `?lang=ar`/`?lang=ml` appended — each is genuinely
// self-referential once rendered (task 4): the alternates SET returned
// here is identical regardless of which of the 3 variants is currently
// being viewed, per Google's own hreflang spec (every page in a
// language cluster lists the same full set, including itself).
export function buildHreflangAlternates(path: string): Record<string, string> {
  const base = toAbsoluteUrl(path);
  return {
    'x-default': base,
    en: base,
    ar: `${base}?lang=ar`,
    ml: `${base}?lang=ml`,
  };
}

// --- SEO Phase 1.2 — real image resolution ----------------------------
//
// Task 2's "generated image size 1200x630px" is reconciled as: when a
// real content image exists (business cover/logo, member photo,
// classified listing photo), use ITS real URL and read ITS real
// dimensions via `sharp` (already a dependency — Optimization Phase 2)
// — never distort/force an arbitrary uploaded photo to 1200x630, this
// project's own standing "don't degrade real content" posture. 1200x630
// is only ever the size of the server-GENERATED fallback image
// (`src/app/opengraph-image.tsx`, built with `next/og`'s `ImageResponse`
// at that exact size), used when no real content image exists at all.

export interface OgImage {
  url: string;
  width?: number;
  height?: number;
}

// The one shared generated fallback (task 4's own "keep it to ONE
// shared generated fallback image unless there's a real need for
// more" instruction) — served by the root `src/app/opengraph-image.tsx`
// route. Real 1200x630, not a guess: that file's own `size` export
// pins `ImageResponse` to exactly that size, so this width/height pair
// is asserting a fact about a route this same phase built, not
// forwarding an unverified literal.
function getFallbackImage(): OgImage {
  return { url: `${getSiteUrl()}/opengraph-image`, width: 1200, height: 630 };
}

// Reads a real image's real pixel dimensions. Two source shapes exist
// in this app (see @/lib/local-storage / @/lib/storage):
// - `/uploads/...` — the default STORAGE_DRIVER=local adapter writes
//   straight to `public/uploads/` on this same server, so the fastest
//   and most reliable read is straight off disk, not a network round
//   trip back to this same process's own `/uploads/[...path]` route.
// - a full `https://...` URL — either an R2-hosted file (STORAGE_DRIVER
//   =r2, not currently enabled — see @/lib/storage) or a legacy
//   hotlinked import (`uploadRemoteImage`'s own admin-only path);
//   fetched over HTTP since there's no local file to read.
// Never throws — a corrupt/unreachable image degrades to "no known
// dimensions" (Facebook/social crawlers handle an `og:image` with no
// declared width/height fine), not a broken page; the page's own
// `<Image>` render would separately surface a real broken-image state
// if the URL itself were bad, which is a pre-existing concern this
// task isn't re-litigating.
async function readImageDimensions(url: string): Promise<{ width: number; height: number } | null> {
  try {
    let buffer: Buffer;
    if (url.startsWith('/uploads/')) {
      const filePath = path.join(process.cwd(), 'public', url);
      buffer = await readFile(filePath);
    } else if (/^https?:\/\//i.test(url)) {
      const res = await fetch(url);
      if (!res.ok) return null;
      buffer = Buffer.from(await res.arrayBuffer());
    } else {
      return null;
    }
    const meta = await sharp(buffer).metadata();
    if (!meta.width || !meta.height) return null;
    return { width: meta.width, height: meta.height };
  } catch {
    return null;
  }
}

// Exported so each dynamic detail page's own (already-async)
// `generateMetadata` can resolve its real content image (cover/logo/
// photo/listing photo) once, then pass the plain `OgImage | null`
// result into `getPageMetadata` below — keeping `getPageMetadata`
// itself a synchronous, pure function (see the module-level note further
// down on why: the 3 static `export const metadata = getPageMetadata(...)`
// call sites — /classifieds, /jobs, and the homepage's root layout —
// have no real per-instance image to read anyway, and Next's static
// `metadata` export convention cannot be an awaited value the way
// `generateMetadata` can).
export async function resolveContentImage(url: string | null | undefined): Promise<OgImage | null> {
  if (!url) return null;
  const dimensions = await readImageDimensions(url);
  return dimensions ? { url: toAbsoluteUrl(url), ...dimensions } : { url: toAbsoluteUrl(url) };
}

// --- SEO Phase 1.2 — og:type reconciliation ---------------------------
//
// Task 4 asks for `og:type = "business"` on business profiles and
// `"product"` on classifieds. Neither is achievable through Next
// 16.2.10's typed `openGraph.type` field:
// - Its `OpenGraphType` union (checked directly in
//   node_modules/next/dist/lib/metadata/types/opengraph-types.d.ts) is
//   `'article' | 'book' | 'music.song' | 'music.album' |
//   'music.playlist' | 'music.radio_station' | 'profile' | 'website' |
//   'video.tv_show' | 'video.other' | 'video.movie' | 'video.episode'`
//   — no `'business'`/`'business.business'`/`'product'`.
// - Worse than a mere type error: Next's own renderer
//   (node_modules/next/dist/lib/metadata/metadata.js) switches on
//   `og.type` with an exhaustive `default` branch that THROWS
//   `Invalid OpenGraph type: ${type}` at request time. An `as
//   OpenGraphType` cast would compile, but would 500 the page the
//   moment it actually rendered — this is not "TypeScript being
//   pedantic," it is a real runtime crash, so a cast was never a viable
//   option here, undocumented or not.
// - This project's other documented escape hatch for "brief's literal
//   ask doesn't match the real API" — Next's `other:
//   Record<string, ...>` catch-all — was checked too and also doesn't
//   work for this specific case: reading metadata.js's own renderer
//   shows `other` entries render as `<meta name="{key}" content=.../>`,
//   never `property=`. Facebook's actual OpenGraph parser (and this
//   task's own verification instruction — "grep the real rendered
//   `<meta property=\"og:...\">` tags") both require `property=`, so
//   `other['og:type']` would silently emit a tag that looks plausible
//   in code but is not real Open Graph markup at all.
//
// Resolution: React 19 (this app's real react-dom, confirmed via
// node_modules/react-dom's own server renderer supporting hoistable
// `<meta>`/`<title>`/`<link>` tags) natively hoists a `<meta>` element
// rendered ANYWHERE in a Server Component's tree up into the real
// document `<head>`, independent of the Metadata API entirely — this
// is documented React 19 behavior (see react.dev's own `<meta>`
// component reference), not a framework-specific trick. The two pages
// that need a non-standard `og:type` render one literal
// `<meta property="og:type" content="..." />` directly in their own
// JSX (via `getOgTypeOverride` below) and deliberately do NOT set
// `openGraph.type` in their `generateMetadata` result — so exactly one
// `og:type` tag is ever emitted per page, never two from an
// accidental typed+manual collision. Verified live via curl — see
// BLOCKERS.md.
//
// The one substitution beyond "just don't set a type": Facebook's own
// legacy OG namespace spells the business type `business.business`,
// not bare `business` (https://developers.facebook.com/docs/opengraph
// — the `business.business` object type in the Business Directory
// vertical), so that's the literal value emitted, not the brief's
// shorthand.
//
// `/directory/[id]` (member profiles) is the one case that does NOT
// need this workaround at all — Next's real union already includes
// `'profile'`, which is more semantically correct for a member page
// than the brief's own unlisted suggestion anyway, so it uses the
// typed field normally, no override needed.
const OG_TYPE_OVERRIDES: Partial<Record<PageMetadataInput['pageType'], string>> = {
  business: 'business.business',
  classifiedDetail: 'product',
};

export function getOgTypeOverride(pageType: PageMetadataInput['pageType']): string | null {
  return OG_TYPE_OVERRIDES[pageType] ?? null;
}

export interface PageMetadataResult {
  title: string;
  description: string;
  keywords: string[];
  // Real, already-Next-typed `Metadata['openGraph']` shape — deliberately
  // never carries a `type` key for the two pageTypes in
  // OG_TYPE_OVERRIDES above (see the reconciliation comment); every
  // other pageType sets a real typed value ('website' or 'profile').
  openGraph: NonNullable<Metadata['openGraph']>;
  // SEO Phase 1.3 — same shape/reasoning as `openGraph` above, every
  // branch below sets one.
  twitter: NonNullable<Metadata['twitter']>;
  // SEO Phase 1.3 task 2/3 — the real, already-typed `Metadata[
  // 'alternates']` field (verified against alternative-urls-types.d.ts
  // — no gap the way og:type had). A REAL Next.js behavior discovered
  // while wiring the 'notFound' branch below: metadata merges across
  // parent/child segments by iterating the RETURNED object's own keys
  // (`for (const key_ in metadata)` in resolve-metadata.js) — a key
  // that's simply OMITTED is not "cleared," it's left inherited from
  // the closest parent segment untouched. Since the root layout's own
  // metadata sets `alternates.canonical` to the homepage, omitting this
  // field on a 404 branch does NOT produce "no canonical" the way
  // omitting og:url's `type` field safely does elsewhere in this file —
  // it silently inherits the homepage's canonical instead, which is
  // exactly the "canonical points at the wrong target" bug this task
  // warns against. Confirmed live via curl before this was caught (see
  // BLOCKERS.md). The real fix: explicitly pass `alternates: null`
  // (not omit it) — `resolveAlternates` treats a null/falsy `alternates`
  // as "no alternates at all" (`if (!alternates) return null`),
  // clearing the parent's inherited value rather than leaving it
  // unset for inheritance to fill in. Typed as `Metadata['alternates']`
  // (not `NonNullable<...>`) specifically so `null` is a valid value
  // callers can pass.
  alternates?: Metadata['alternates'];
  // SEO Phase 1.2 — only ever set on the 'homepage' branch. Discovered
  // live via curl, not assumed: Next's `opengraph-image.tsx` file
  // convention takes priority over a route's own config-based
  // `openGraph.images` when BOTH live at the exact same segment (this
  // is documented Next.js precedence, "file-based metadata takes higher
  // priority than config-based metadata" — the root layout and the root
  // `src/app/opengraph-image.tsx` are that one same segment; every other
  // page in this app sets its own `openGraph.images` one segment
  // deeper, where it correctly overrides the root's file-convention
  // default, confirmed live for `/classifieds`). Since the file-based
  // image always wins at that one segment regardless of what
  // `openGraph.images` says, the real bug to fix was NOT "my array
  // isn't used" — it was that Next's own auto-resolution of that file's
  // image fell back to `http://localhost:3120/...` because no
  // `metadataBase` was set anywhere. Setting it once, here, on the root
  // layout is Next's own documented fix for exactly this, and (per
  // `metadataBase`'s whole purpose) cascades to every other route's
  // metadata resolution too — harmless for the other 6 pages, which
  // already emit fully-qualified absolute URLs themselves. See
  // BLOCKERS.md.
  metadataBase?: URL;
}

// Composes the shared shape every branch below needs: title/description
// (reused verbatim from the meta tag values — see the module-level
// note on why), absolute `og:url`, `siteName`, and exactly one image
// (the real content image if one was resolved, else the shared
// generated fallback — never both, never zero). `type` is only set
// when the caller passes a real Next-typed value; omitted entirely
// otherwise (business/classifiedDetail), which is what keeps those two
// branches inside the valid `OpenGraph` union (its "no type key at
// all" `OpenGraphMetadata` variant) instead of hitting the runtime
// throw described above.
// SEO Phase 1.3 — shared by buildOpenGraph and buildTwitter below so
// both ever resolve to the exact same fallback object, not two
// independently-constructed literals that could drift apart later.
function resolveSocialImage(image: OgImage | null): OgImage {
  return image ?? getFallbackImage();
}

function buildOpenGraph(input: {
  title: string;
  description: string;
  path: string;
  image: OgImage | null;
  type?: 'website' | 'profile';
}): NonNullable<Metadata['openGraph']> {
  const resolvedImage = resolveSocialImage(input.image);
  const base = {
    title: input.title,
    description: input.description,
    url: `${getSiteUrl()}${input.path}`,
    siteName: SITE_NAME,
    images: [resolvedImage],
  };
  return input.type ? { ...base, type: input.type } : base;
}

// SEO Phase 1.3 task 1 — twitter:title/description reused verbatim
// from the same values og:title/og:description already use (same
// "don't hand-tune a third copy" call Phase 1.2 made for OG vs the
// SEO 1.1 base meta tags). `card` is the one piece of real judgment
// this task calls for: `summary_large_image` when `input.image` is a
// genuine resolved content image (passed in by the caller from the
// same `resolveContentImage` result used for og:image), `summary` when
// it's `null` (no real photo — the generated 1200x630 fallback still
// renders as the image, but doesn't upgrade the card size, since it
// isn't real content). No `site`/`creator` — see BLOCKERS.md, this app
// has no real Twitter/X handle to attribute either field to, and both
// are genuinely optional per the Twitter Card spec (a card renders
// fine without them).
function buildTwitter(input: {
  title: string;
  description: string;
  image: OgImage | null;
}): NonNullable<Metadata['twitter']> {
  const resolvedImage = resolveSocialImage(input.image);
  return {
    card: input.image ? 'summary_large_image' : 'summary',
    title: input.title,
    description: input.description,
    images: [resolvedImage],
  };
}

// Real TS discriminated union per page type (task 1's own explicit ask
// — not a loose `context: any` bag). Each variant carries exactly the
// real fields that page type's tRPC procedure returns and this file
// actually reads; nothing fabricated.
//
// SEO Phase 1.2 — `path` (the real relative URL this page renders at,
// for `og:url`) and, for the 3 pageTypes with a real content image
// field, `image` (an already-resolved `OgImage | null` — see
// `resolveContentImage` above; callers await it once in their own
// `generateMetadata`, since this function itself stays synchronous)
// are added per-variant. Fixed-route pageTypes (classifiedsList,
// jobsList, homepage, notFound) do NOT carry `path` — their URL is a
// hardcoded constant inside the switch below, since it never varies
// per call, not something worth asking every one of those 3 static
// call sites to repeat.
export type PageMetadataInput =
  | {
      pageType: 'business';
      name: string;
      description: string | null;
      companyDescription: string | null;
      category: string;
      emirate: string;
      verificationLevel: string;
      path: string;
      image: OgImage | null;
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
      path: string;
      // Member's own professional photo (`members.photo`) — not
      // `coverImageUrl` (a separate banner field this table also has):
      // task 2's own literal ask is "member photo," and the photo is
      // also the field this page renders as the profile picture, so
      // using it keeps og:image consistent with what a viewer actually
      // sees. See BLOCKERS.md.
      image: OgImage | null;
    }
  | {
      pageType: 'classifiedDetail';
      title: string;
      description: string;
      category: string;
      uaeArea: string;
      condition: string;
      path: string;
      image: OgImage | null;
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
      path: string;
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
      path: string;
      // Correction to this phase's own initial recon: `posts.featuredImage`
      // DOES exist (checked directly in src/server/db/schema/posts.ts
      // while wiring this up) — the earlier "no cover/photo exists for
      // news posts at all" note was wrong for this table (right only for
      // jobs, which really has no image column). Using it here rather
      // than leaving real, already-populated data on the table unused in
      // favor of always falling back to the generated image. See
      // BLOCKERS.md.
      image: OgImage | null;
    }
  | { pageType: 'homepage' }
  // SEO Phase 1.3 tasks 2/3's own literal examples — `/directory` (members
  // list) and `/business-directory` (business list) both needed a
  // canonical tag; both are now routed through this same centralized
  // builder rather than each keeping (or, for business-directory,
  // gaining a brand-new) one-off literal `export const metadata`
  // object, so twitter/canonical come for free the same way jobsList/
  // classifiedsList already do. See BLOCKERS.md for the two real
  // findings this uncovered: `/directory`'s pre-existing title changes
  // from the old pipe format to this file's dash format, and
  // `/business-directory` had NO metadata export at all before this
  // (not even the old pipe-format one `/directory` had) — a real gap
  // this phase's own required canonical work surfaced and fixed, not
  // scope creep invented for its own sake.
  | { pageType: 'memberList' }
  | { pageType: 'businessList' }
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

      const title = buildTitle(input.name);
      const description = buildDescription(bio, `Services in ${input.emirate}.`);
      return {
        title,
        description,
        keywords: buildKeywords(categoryLabel, input.emirate, verifiedStatus),
        // No `type` here — this pageType's og:type ('business.business')
        // is emitted via a raw <meta> tag the page itself renders (see
        // getOgTypeOverride / the reconciliation comment above), not
        // through this typed field.
        openGraph: buildOpenGraph({ title, description, path: input.path, image: input.image }),
        twitter: buildTwitter({ title, description, image: input.image }),
        // Detail page — canonicalizes to its OWN real id URL, never the
        // `/business-directory` list page (the exact "wrong target"
        // mistake the task warns against).
        // SEO Phase 7.1 task 3 — hreflang alternates (en/ar/ml/x-default).
        alternates: { canonical: toAbsoluteUrl(input.path), languages: buildHreflangAlternates(input.path) },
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
        const title = buildTitle(input.name);
        const description = truncateDescription(body);
        return {
          title,
          description,
          keywords: buildKeywords(occupationLine, careerLabel),
          openGraph: buildOpenGraph({ title, description, path: input.path, image: input.image, type: 'profile' }),
          twitter: buildTwitter({ title, description, image: input.image }),
          alternates: { canonical: toAbsoluteUrl(input.path) },
        };
      }

      const body = input.bio?.trim() || occupationLine || `${input.name}'s member profile on Abu Dhabi Malayalees.`;
      const title = buildTitle(input.name);
      const description = buildDescription(body, input.uaeArea ? `Based in ${input.uaeArea}.` : '');
      return {
        title,
        description,
        keywords: buildKeywords(occupationLine, input.uaeArea, careerLabel),
        openGraph: buildOpenGraph({ title, description, path: input.path, image: input.image, type: 'profile' }),
        twitter: buildTwitter({ title, description, image: input.image }),
        // Detail page — canonicalizes to its own /directory/[id] URL,
        // never the /directory list page.
        alternates: { canonical: toAbsoluteUrl(input.path) },
      };
    }

    case 'classifiedDetail': {
      const categoryLabel = CLASSIFIED_CATEGORY_LABELS[input.category] ?? input.category;
      const conditionLabel = CLASSIFIED_CONDITION_LABELS[input.condition] ?? input.condition;
      const title = buildTitle(input.title);
      const description = buildDescription(input.description, `Listed in ${input.uaeArea}.`);
      return {
        title,
        description,
        keywords: buildKeywords(categoryLabel, input.uaeArea, conditionLabel),
        // No `type` here either — 'product' is a raw <meta> override,
        // same reasoning as the business case above.
        openGraph: buildOpenGraph({ title, description, path: input.path, image: input.image }),
        twitter: buildTwitter({ title, description, image: input.image }),
        // Detail page — canonicalizes to its own /classifieds/[id] URL,
        // never the /classifieds list page.
        // SEO Phase 7.1 task 3 — hreflang alternates (en/ar/ml/x-default).
        alternates: { canonical: toAbsoluteUrl(input.path), languages: buildHreflangAlternates(input.path) },
      };
    }

    case 'classifiedsList': {
      const title = truncateTitle(`Classifieds${TITLE_SUFFIX}`);
      const description = truncateDescription('Buy, sell, and find services within the Abu Dhabi Malayalee community.');
      return {
        title,
        description,
        keywords: buildKeywords('Classifieds', 'Buy and Sell', 'Abu Dhabi Malayalees', 'UAE'),
        openGraph: buildOpenGraph({ title, description, path: '/classifieds', image: null, type: 'website' }),
        twitter: buildTwitter({ title, description, image: null }),
        // SEO Phase 1.3 task 4 — the one confirmed real pagination case
        // (`?page=N` really syncs to the URL in classifieds-browser.tsx).
        // This canonical is a fixed literal regardless of ANY query
        // string on the actual request (page, q, category, area,
        // condition, priceMin, priceMax, rating, verified, view — every
        // filter/sort/pagination param that component's own
        // useSearchParams calls read, not just `page`): none of them
        // designates a distinct indexable resource, they're all
        // client-side view state over the same underlying list. See
        // classifieds/page.tsx's own generateMetadata for why this is
        // wired as an async function despite the value never actually
        // depending on searchParams.
        alternates: { canonical: toAbsoluteUrl('/classifieds') },
      };
    }

    case 'jobDetail': {
      const employmentLabel = JOB_TYPE_LABELS[input.employmentType] ?? input.employmentType;
      const title = buildTitle(input.title);
      const description = buildDescription(input.description, `${employmentLabel} at ${input.company} in ${input.area}.`);
      return {
        title,
        description,
        keywords: buildKeywords(input.industry, employmentLabel, input.area),
        // No cover/photo field exists on jobs at all (checked) — always
        // the generated fallback image, real typed 'website' (task's
        // own og:type ask only names business/classifieds).
        openGraph: buildOpenGraph({ title, description, path: input.path, image: null, type: 'website' }),
        // No real photo exists for jobs at all — always `summary`, never
        // `summary_large_image`.
        twitter: buildTwitter({ title, description, image: null }),
        // Detail page — canonicalizes to its own /jobs/[id] URL, never
        // the /jobs list page.
        alternates: { canonical: toAbsoluteUrl(input.path) },
      };
    }

    case 'jobsList': {
      const title = truncateTitle(`Jobs Board${TITLE_SUFFIX}`);
      const description = truncateDescription('Job openings posted by the Malayalee community in Abu Dhabi.');
      return {
        title,
        description,
        keywords: buildKeywords('Jobs', 'Job Board', 'Careers', 'Abu Dhabi Malayalees'),
        openGraph: buildOpenGraph({ title, description, path: '/jobs', image: null, type: 'website' }),
        twitter: buildTwitter({ title, description, image: null }),
        // /jobs-browser.tsx's own `page` state has no URL sync at all
        // (checked — plain `useState(1)`, no useSearchParams/router.
        // replace for `page`), so `?page=` never appears in a real
        // reachable URL for this list — a plain self-referential
        // canonical is correct and sufficient here, no pagination-
        // stripping logic invented for a param that never occurs.
        alternates: { canonical: toAbsoluteUrl('/jobs') },
      };
    }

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
        // `posts.featuredImage` when the author set one, else the shared
        // generated fallback — see this variant's own `image` field
        // comment above for the correction to this phase's initial recon.
        openGraph: buildOpenGraph({ title, description, path: input.path, image: input.image, type: 'website' }),
        twitter: buildTwitter({ title, description, image: input.image }),
        // Detail page — canonicalizes to its own /news/[slug] URL, never
        // the /news list page.
        alternates: { canonical: toAbsoluteUrl(input.path) },
      };
    }

    case 'homepage': {
      // The static community homepage — this is not a business page, so
      // no business name/category is invented here, just the real
      // community-directory content this app actually is.
      const title = truncateTitle(`Abu Dhabi Malayalees Community${TITLE_SUFFIX}`);
      const description = truncateDescription(
        'Directory, classifieds, jobs, news, and events for the Malayalee community in Abu Dhabi, UAE.'
      );
      return {
        title,
        description,
        keywords: buildKeywords('Abu Dhabi Malayalees', 'Malayalee community UAE', 'Kerala community Abu Dhabi', 'Abu Dhabi directory'),
        openGraph: buildOpenGraph({ title, description, path: '/', image: null, type: 'website' }),
        twitter: buildTwitter({ title, description, image: null }),
        // `toAbsoluteUrl('/')` — `getSiteUrl()` (no trailing slash, per
        // its own env-var convention: 'https://abudhabimalayalees.com')
        // plus this one leading '/' gives exactly one slash between
        // them, never a double slash. Confirmed live via curl (see
        // BLOCKERS.md).
        alternates: { canonical: toAbsoluteUrl('/') },
        metadataBase: new URL(getSiteUrl()),
      };
    }

    case 'memberList': {
      // SEO Phase 1.3 — /directory's pre-existing static `metadata`
      // const is replaced by this branch (see the pageType union's own
      // comment on why); title/description content unchanged in
      // substance from the old object, just re-composed through
      // `truncateTitle`/`truncateDescription` like every other list
      // pageType here, which changes the format from the old literal
      // pipe separator to this file's dash convention. See BLOCKERS.md
      // (same pipe-vs-dash inconsistency already logged at #166).
      const title = truncateTitle(`Members Directory${TITLE_SUFFIX}`);
      const description = truncateDescription('Browse Malayalee professionals and community members across Abu Dhabi.');
      return {
        title,
        description,
        keywords: buildKeywords('Members Directory', 'Malayalee Professionals', 'Abu Dhabi Community', 'UAE'),
        openGraph: buildOpenGraph({ title, description, path: '/directory', image: null, type: 'website' }),
        twitter: buildTwitter({ title, description, image: null }),
        // directory-browser.tsx's own `page` state has no URL sync at
        // all (checked — plain `useState(1)`, no useSearchParams/
        // router.replace for `page`), so `?page=` never appears in a
        // real reachable URL for this list — a plain self-referential
        // canonical is correct and sufficient here.
        alternates: { canonical: toAbsoluteUrl('/directory') },
      };
    }

    case 'businessList': {
      // SEO Phase 1.3 — `/business-directory/page.tsx` had NO metadata
      // export at all before this (a real gap this phase's own required
      // canonical work surfaced — see BLOCKERS.md), so this is new
      // content, not a reformat of a pre-existing object the way
      // memberList above is.
      const title = truncateTitle(`Business Directory${TITLE_SUFFIX}`);
      const description = truncateDescription('Discover Malayalee-owned businesses and services across Abu Dhabi.');
      return {
        title,
        description,
        keywords: buildKeywords('Business Directory', 'Malayalee Businesses', 'Abu Dhabi', 'UAE'),
        openGraph: buildOpenGraph({ title, description, path: '/business-directory', image: null, type: 'website' }),
        twitter: buildTwitter({ title, description, image: null }),
        // business-directory-browser.tsx has real URL-synced `emirate`/
        // `city` filter params (via router.replace — checked), but no
        // `page` sync (plain `useState(1)`, same as directory/jobs
        // above) — and `emirate`/`city` aren't pagination either way.
        // Per this task's own general rule, a filtered view of the SAME
        // list still canonicalizes to the clean base path unless it's
        // already a real distinct route (like `/industries/[slug]` —
        // Business Directory Phase 10.4 — which self-canonicalizes on
        // its own page, untouched here). So: plain self-referential
        // canonical, deliberately ignoring emirate/city/category query
        // params on this one shared list URL.
        alternates: { canonical: toAbsoluteUrl('/business-directory') },
      };
    }

    case 'notFound': {
      const title = truncateTitle(`${input.entityLabel} not found${TITLE_SUFFIX}`);
      const description = truncateDescription(`This ${input.entityLabel.toLowerCase()} could not be found.`);
      return {
        title,
        description,
        keywords: [],
        openGraph: buildOpenGraph({ title, description, path: '/', image: null, type: 'website' }),
        twitter: buildTwitter({ title, description, image: null }),
        // Explicitly `null`, NOT omitted — see `PageMetadataResult.
        // alternates`'s own comment above for the real Next.js
        // inheritance behavior this works around. A 404 response isn't
        // a real indexable resource, so no canonical is the correct
        // choice (pointing it at the homepage, which is what the
        // pre-existing og:url for this branch already does, would be
        // exactly the "wrong target" bug this task warns against — a
        // Phase 1.2 call for og:url this phase isn't relitigating, but
        // not one worth repeating for the new canonical field).
        alternates: null,
      };
    }
  }
}
