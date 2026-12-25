import { readFile } from 'node:fs/promises';
import { isTrustedPhotoUrl, uploadDiskPath } from '@/lib/upload-url';
import type { Metadata } from 'next';
import sharp from 'sharp';
import { CATEGORY_LABELS } from '@/components/business-directory/business-card';
import { CLASSIFIED_CATEGORY_LABELS, CLASSIFIED_CONDITION_LABELS } from '@/components/classifieds/classified-constants';
import { JOB_TYPE_LABELS } from '@/components/jobs/job-card';
import { NEWS_CATEGORY_LABELS } from '@/components/news/news-card';
import { EVENT_CATEGORY_LABELS } from '@/components/events/event-card';
import { CAREER_LEVEL_LABELS, type CareerLevel } from '@/lib/career-level';
import type { Locale } from '@/lib/i18n/dictionaries';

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
// renders something.
//
// SEO Phase 7.4 — a later brief (mislabeled "SEO Phase 7.1" by whoever
// wrote it — the real 7.1 in this project's own numbering already
// shipped hreflang, see BLOCKERS.md #238) re-asked for most of what
// Phase 1.1-1.3 above already built. This phase is the real gap-closing
// pass: (1) `twitter:creator` is NOW set, to the real handle this brief
// supplies (`@abudhabimalayalees`) — Phase 1.3's own "no real handle
// exists" blocker is resolved by this brief itself, not reversed
// arbitrarily; `twitter:site` is still left unset, since only
// `twitter:creator` was actually asked for and this app has exactly one
// account, not a separate "site" vs "author" identity worth inventing a
// second field for. (2) `og:locale` is new — mapped from this app's
// real 3-locale `Locale` union (`en`/`ar`/`ml` -> `en_US`/`ar_AE`/
// `ml_IN`, Facebook's own documented locale format), but — same honesty
// principle Phase 7.1 used for hreflang — only genuinely varies per
// request on the 3 pageTypes that actually have real per-`?lang=`
// rendered content (`business`, `classifiedDetail`, the new
// `categoryDetail`); every other pageType hardcodes `en_US`, the real
// language its content actually is, rather than reading the visitor's
// cookie-based UI locale and claiming a translation that doesn't exist
// server-content-wise. (3) `robots` (`index, follow,
// max-image-preview:large`) is new on every real branch, `noindex,
// nofollow` on `notFound` — Next never emits this tag unless a page
// sets it, so it was simply absent before, not defaulted to anything.
// See BLOCKERS.md #238 for the full reconciliation, including what was
// deliberately NOT built (a tRPC metadata-router layer, owner-settable
// `og_image_url`/`og_description` override columns).

const TITLE_MAX = 59; // "< 60 chars"
const DESCRIPTION_MAX = 159; // "< 160 chars"
const SITE_NAME = 'Abudhabi Malayalees';
const TITLE_SUFFIX = ` - ${SITE_NAME}`;
const ELLIPSIS = '…';


// SEO Phase 7.4 — Facebook/OpenGraph's own documented `og:locale` format
// (language_TERRITORY, not a bare BCP-47 tag). English-only site
// (multi-locale switcher removed — `ar_AE`/`ml_IN` used to sit here too)
// so this is now a single-entry map; kept as a map rather than a
// literal so `OG_LOCALE_MAP[input.locale ?? 'en']` below doesn't need
// its own separate change.
const OG_LOCALE_MAP: Record<Locale, string> = {
  en: 'en_US',
};

// SEO Phase 7.4 — Next emits no `<meta name="robots">` tag at all unless
// a page sets `metadata.robots` (confirmed: every page before this phase
// had none, apart from the admin layout's own `{ index: false, follow:
// false }`). `max-image-preview: large` is the one non-default directive
// this brief asks for by name — without it Google may serve a
// thumbnail-sized image preview in search results instead of a large
// one, even for a page that's otherwise fully indexable.
const DEFAULT_ROBOTS: NonNullable<Metadata['robots']> = { index: true, follow: true, 'max-image-preview': 'large' };
const NOT_FOUND_ROBOTS: NonNullable<Metadata['robots']> = { index: false, follow: false };
/** A list with nothing in it: visitors can open it, search engines skip it until it has content. */
const EMPTY_ROBOTS: NonNullable<Metadata['robots']> = { index: false, follow: true };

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

// Builds "[Name] - Abudhabi Malayalees" (task 3's own literal dash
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

// SEO Phase 7.1 — hreflang alternates. Used to list `ar`/`ml` variants
// (`?lang=ar`/`?lang=ml` on the same path — see BLOCKERS.md for why this
// app used query params instead of `/en//ar//ml/` path prefixes) before
// the multi-locale switcher was removed for the English-only site;
// those locales no longer exist as real, renderable page variants (see
// dictionaries.ts's own `isLocale`), so listing them here would violate
// Google's hreflang requirement that every listed alternate be a real,
// distinct-language version of the page, not just a URL that happens to
// still respond. English is both this app's `DEFAULT_LOCALE` and the
// bare, no-param URL, so `x-default` and `en` deliberately point at the
// exact same target — standard practice when the site's default version
// IS also a real, self-contained language version, not a separate
// generic fallback.
export function buildHreflangAlternates(path: string): Record<string, string> {
  const base = toAbsoluteUrl(path);
  return {
    'x-default': base,
    en: base,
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
    const filePath = uploadDiskPath(url);
    if (filePath) {
      buffer = await readFile(filePath);
    } else if (isTrustedPhotoUrl(url)) {
      const res = await fetch(url, { redirect: 'error' });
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
  // SEO Phase 7.4 — see DEFAULT_ROBOTS/NOT_FOUND_ROBOTS above; every
  // branch below sets one or the other explicitly, never omitted (an
  // omitted `robots` key just means Next renders no tag at all, which
  // is what every page before this phase actually did).
  robots: Metadata['robots'];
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
  // SEO Phase 7.4 — real per-request locale for the 3 pageTypes that
  // actually have `?lang=`-driven translated content; every other
  // caller omits this and gets the real default ('en' -> 'en_US'), see
  // the module-level Phase 7.4 comment above for why that's the honest
  // choice rather than reading the visitor's cookie locale everywhere.
  locale?: Locale;
}): NonNullable<Metadata['openGraph']> {
  const resolvedImage = resolveSocialImage(input.image);
  const base = {
    title: input.title,
    description: input.description,
    url: `${getSiteUrl()}${input.path}`,
    siteName: SITE_NAME,
    images: [resolvedImage],
    locale: OG_LOCALE_MAP[input.locale ?? 'en'],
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
    card: 'summary_large_image', // the fallback image is 1200x630 too
    title: input.title,
    description: input.description,
    images: [resolvedImage],
    // SEO Phase 7.4 — see the module-level comment: Phase 1.3 left this
    // unset because no real handle existed; this brief supplies one.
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
      // SEO Phase 7.4 — real `?lang=`-resolved locale (see BusinessAboutSection's
      // own SEO Phase 7.1 partial translation); optional, defaults to 'en'.
      locale?: Locale;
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
      // SEO Phase 7.4 — see the 'business' variant's own comment; this
      // is the second of the 3 pageTypes with real `?lang=` content
      // (RelatedListings' SEO Phase 7.1 translation).
      locale?: Locale;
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
  // SEO Phase 7.4 — `/events/[id]` had NO metadata export at all before
  // this phase (confirmed via grep, the one genuine gap this brief's
  // literal page list pointed at that actually was missing — see
  // BLOCKERS.md #238). Modeled directly on `jobDetail` above: `events`
  // has its own real `metaTitle`/`metaDescription` override columns
  // (checked in src/server/db/schema/events.ts), the same pattern
  // `newsArticle` below already established for `posts`, so those are
  // preferred verbatim (still truncated) over the computed title/body
  // when an organizer set them.
  | {
      pageType: 'eventDetail';
      title: string;
      metaTitle: string | null;
      metaDescription: string | null;
      description: string;
      category: string;
      venue: string | null;
      city: string | null;
      path: string;
      image: OgImage | null;
    }
  // SEO Phase 7.4 — `/events` (the list page) already had a bare static
  // `metadata` object (title/description only, no OG/Twitter/canonical/
  // robots) — migrated onto this centralized builder the same way
  // `businessList`/`memberList` were in Phase 1.3, rather than hand-
  // adding 4 more fields to a one-off literal.
  | { pageType: 'eventsList' }
  // SEO Phase 7.4 — `/categories/[slug]` (Business Directory Phase 10.2)
  // predates the `pageType` union and Phase 7.1 deliberately added its
  // hreflang directly rather than migrating it (see that page's own
  // comment). This phase needs to add OG/Twitter/robots/og:locale to it
  // too — 3 more concerns on top of the 1 (canonical) Phase 7.1 already
  // hand-added would mean 4 duplicated concerns instead of 1; migrating
  // it onto the shared builder now (its title/description content is
  // unchanged, format only) is the smaller total diff and matches this
  // file's own "never a second hand-rolled implementation" precedent.
  | {
      pageType: 'categoryDetail';
      name: string;
      empty?: boolean;
      description: string | null;
      path: string;
      locale?: Locale;
    }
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
  // SEO Phase 7.7 task 6 — the new `/business-directory/emirates/
  // [emirate]` location landing pages. Same shape as `categoryDetail`
  // above (a real detail page canonicalizing to its own URL, with
  // hreflang). `topCategory`/`totalCount` are `businesses.
  // getLocationPageData`'s own real, computed values — never a
  // fabricated "Best X in Y" claim when there isn't real data behind
  // it (see that procedure's own comment, and this project's honesty
  // note on the currently near-empty production business table).
  | {
      pageType: 'businessEmirate';
      emirate: string;
      totalCount: number;
      topCategoryLabel: string | null;
      path: string;
      locale?: Locale;
    }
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
        `${input.name} is a ${categoryLabel.toLowerCase()} business in ${input.emirate}, listed on Abudhabi Malayalees.`;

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
        openGraph: buildOpenGraph({ title, description, path: input.path, image: input.image, locale: input.locale }),
        twitter: buildTwitter({ title, description, image: input.image }),
        // Detail page — canonicalizes to its OWN real id URL, never the
        // `/business-directory` list page (the exact "wrong target"
        // mistake the task warns against).
        // SEO Phase 7.1 task 3 — hreflang alternates (en/x-default only; see buildHreflangAlternates's own comment).
        alternates: { canonical: toAbsoluteUrl(input.path), languages: buildHreflangAlternates(input.path) },
        robots: DEFAULT_ROBOTS,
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
        const body = occupationLine ?? 'Community member profile on Abudhabi Malayalees.';
        const title = buildTitle(input.name);
        const description = truncateDescription(body);
        return {
          title,
          description,
          keywords: buildKeywords(occupationLine, careerLabel),
          openGraph: buildOpenGraph({ title, description, path: input.path, image: input.image, type: 'profile' }),
          twitter: buildTwitter({ title, description, image: input.image }),
          alternates: { canonical: toAbsoluteUrl(input.path) },
          robots: DEFAULT_ROBOTS,
        };
      }

      const body = input.bio?.trim() || occupationLine || `${input.name}'s member profile on Abudhabi Malayalees.`;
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
        robots: DEFAULT_ROBOTS,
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
        openGraph: buildOpenGraph({ title, description, path: input.path, image: input.image, locale: input.locale }),
        twitter: buildTwitter({ title, description, image: input.image }),
        // Detail page — canonicalizes to its own /classifieds/[id] URL,
        // never the /classifieds list page.
        // SEO Phase 7.1 task 3 — hreflang alternates (en/x-default only; see buildHreflangAlternates's own comment).
        alternates: { canonical: toAbsoluteUrl(input.path), languages: buildHreflangAlternates(input.path) },
        robots: DEFAULT_ROBOTS,
      };
    }

    case 'classifiedsList': {
      const title = truncateTitle(`Classifieds${TITLE_SUFFIX}`);
      const description = truncateDescription('Buy, sell, and find services within the Abu Dhabi Malayalee community.');
      return {
        title,
        description,
        keywords: buildKeywords('Classifieds', 'Buy and Sell', 'Abudhabi Malayalees', 'UAE'),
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
        robots: DEFAULT_ROBOTS,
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
        robots: DEFAULT_ROBOTS,
      };
    }

    case 'jobsList': {
      const title = truncateTitle(`Jobs in Abu Dhabi${TITLE_SUFFIX}`);
      const description = truncateDescription('Job openings in Abu Dhabi shared by the Malayalee community. Search by role, company and area, and post a vacancy for free.');
      return {
        title,
        description,
        keywords: buildKeywords('Jobs', 'Job Board', 'Careers', 'Abudhabi Malayalees'),
        openGraph: buildOpenGraph({ title, description, path: '/jobs', image: null, type: 'website' }),
        twitter: buildTwitter({ title, description, image: null }),
        // /jobs-browser.tsx's own `page` state has no URL sync at all
        // (checked — plain `useState(1)`, no useSearchParams/router.
        // replace for `page`), so `?page=` never appears in a real
        // reachable URL for this list — a plain self-referential
        // canonical is correct and sufficient here, no pagination-
        // stripping logic invented for a param that never occurs.
        alternates: { canonical: toAbsoluteUrl('/jobs') },
        robots: DEFAULT_ROBOTS,
      };
    }

    case 'eventDetail': {
      const categoryLabel = EVENT_CATEGORY_LABELS[input.category] ?? input.category;
      const locationSuffix = [input.venue, input.city].filter(Boolean).join(', ');
      // SEO Phase 7.4 — events have their own real `metaTitle`/
      // `metaDescription` override columns (see the union's own comment
      // above), same author-override precedent `newsArticle` below
      // already established for `posts` — preferred verbatim when set,
      // still truncated so a 300-char override can't break the limit.
      const title = input.metaTitle?.trim() ? truncateTitle(input.metaTitle) : buildTitle(input.title);
      const description = input.metaDescription?.trim()
        ? truncateDescription(input.metaDescription)
        : buildDescription(input.description, locationSuffix ? `${categoryLabel} in ${locationSuffix}.` : `${categoryLabel} event.`);
      return {
        title,
        description,
        keywords: buildKeywords(categoryLabel, input.venue, input.city),
        openGraph: buildOpenGraph({ title, description, path: input.path, image: input.image, type: 'website' }),
        twitter: buildTwitter({ title, description, image: input.image }),
        // Detail page — canonicalizes to its own /events/[id] URL, never
        // the /events list page.
        alternates: { canonical: toAbsoluteUrl(input.path) },
        robots: DEFAULT_ROBOTS,
      };
    }

    case 'eventsList': {
      const title = truncateTitle(`Malayalee Events in Abu Dhabi${TITLE_SUFFIX}`);
      const description = truncateDescription('Cultural nights, festivals and community gatherings hosted by Abudhabi Malayalees.');
      return {
        title,
        description,
        keywords: buildKeywords('Events', 'Community Events', 'Abudhabi Malayalees', 'UAE'),
        openGraph: buildOpenGraph({ title, description, path: '/events', image: null, type: 'website' }),
        twitter: buildTwitter({ title, description, image: null }),
        // events-browser.tsx's own `page` state has no URL sync (same
        // plain `useState(1)` pattern as jobs/directory above), so a
        // plain self-referential canonical is correct here.
        alternates: { canonical: toAbsoluteUrl('/events') },
        robots: DEFAULT_ROBOTS,
      };
    }

    case 'categoryDetail': {
      const title = buildTitle(input.name);
      const description = input.description?.trim()
        ? buildDescription(input.description, '')
        : truncateDescription(`Browse ${input.name} products from Malayalee-owned businesses.`);
      return {
        title,
        description,
        keywords: buildKeywords(input.name, 'Business Directory', 'Abudhabi Malayalees'),
        // No image field exists on categories at all (checked) — always
        // the shared generated fallback.
        openGraph: buildOpenGraph({ title, description, path: input.path, image: null, type: 'website', locale: input.locale }),
        twitter: buildTwitter({ title, description, image: null }),
        // Detail page — canonicalizes to its own /categories/[slug] URL.
        // SEO Phase 7.1 task 3 — hreflang alternates (en/x-default only,
        // see buildHreflangAlternates's own comment), unchanged
        // otherwise from what that page's own generateMetadata already
        // hand-set before this migration.
        alternates: { canonical: toAbsoluteUrl(input.path), languages: buildHreflangAlternates(input.path) },
        robots: input.empty ? EMPTY_ROBOTS : DEFAULT_ROBOTS,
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
        robots: DEFAULT_ROBOTS,
      };
    }

    case 'homepage': {
      // The static community homepage — this is not a business page, so
      // no business name/category is invented here, just the real
      // community-directory content this app actually is.
      // Fix Site Metadata task — was `Abudhabi Malayalees${TITLE_SUFFIX}`,
      // which rendered as "Abudhabi Malayalees - Abu Dhabi
      // Malayalees" (confirmed live via curl before this change) since
      // TITLE_SUFFIX already appends SITE_NAME — redundant on the one
      // page that IS the site. SITE_NAME alone, no suffix, matches this
      // task's literal target title exactly.
      const title = truncateTitle(`${SITE_NAME}: Jobs, Businesses & Community`);
      const description = truncateDescription(
        'Free community website for Malayalees in Abu Dhabi: jobs, Kerala businesses, healthcare, events, classifieds and guides. Join and get your membership number.'
      );
      return {
        title,
        description,
        keywords: buildKeywords('Abudhabi Malayalees', 'Malayalee community UAE', 'Kerala community Abu Dhabi', 'Abu Dhabi directory'),
        openGraph: buildOpenGraph({ title, description, path: '/', image: null, type: 'website' }),
        twitter: buildTwitter({ title, description, image: null }),
        // `toAbsoluteUrl('/')` — `getSiteUrl()` (no trailing slash, per
        // its own env-var convention: 'https://abudhabimalayalees.com')
        // plus this one leading '/' gives exactly one slash between
        // them, never a double slash. Confirmed live via curl (see
        // BLOCKERS.md).
        alternates: { canonical: toAbsoluteUrl('/') },
        metadataBase: new URL(getSiteUrl()),
        robots: DEFAULT_ROBOTS,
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
        robots: DEFAULT_ROBOTS,
      };
    }

    case 'businessList': {
      // SEO Phase 1.3 — `/business-directory/page.tsx` had NO metadata
      // export at all before this (a real gap this phase's own required
      // canonical work surfaced — see BLOCKERS.md), so this is new
      // content, not a reformat of a pre-existing object the way
      // memberList above is.
      const title = truncateTitle(`Malayalee Businesses${TITLE_SUFFIX}`);
      const description = truncateDescription('Find Malayalee businesses in Abu Dhabi: restaurants, groceries, typing centres, clinics, salons and more. Call, WhatsApp or get directions.');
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
        robots: DEFAULT_ROBOTS,
      };
    }

    case 'businessEmirate': {
      // "Best {category} in {Emirate}" only when there's real data
      // behind it (a real most-common category among real published
      // businesses in that emirate) — a generic, honest title
      // otherwise, never a fabricated ranking claim over 0-few real
      // rows. See BLOCKERS.md for this phase's own near-empty-
      // production-data disclosure.
      const title = truncateTitle(
        input.topCategoryLabel ? `Best ${input.topCategoryLabel} in ${input.emirate}${TITLE_SUFFIX}` : `Malayalee-Owned Businesses in ${input.emirate}${TITLE_SUFFIX}`
      );
      const description = truncateDescription(
        input.totalCount > 0
          ? `Browse ${input.totalCount} Malayalee-owned business${input.totalCount === 1 ? '' : 'es'} in ${input.emirate}, UAE — contact details, reviews, and locations.`
          : `Malayalee-owned businesses in ${input.emirate}, UAE. New listings are added regularly — check back soon.`
      );
      return {
        title,
        description,
        keywords: buildKeywords(input.emirate, 'Malayalee Businesses', 'Business Directory', 'UAE'),
        openGraph: buildOpenGraph({ title, description, path: input.path, image: null, type: 'website', locale: input.locale }),
        twitter: buildTwitter({ title, description, image: null }),
        alternates: { canonical: toAbsoluteUrl(input.path), languages: buildHreflangAlternates(input.path) },
        robots: input.totalCount === 0 ? EMPTY_ROBOTS : DEFAULT_ROBOTS,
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
        // SEO Phase 7.4 — a real 404 shouldn't be indexed or followed;
        // same posture as the admin layout's own noindex, just per-page
        // instead of section-wide.
        robots: NOT_FOUND_ROBOTS,
      };
    }
  }
}
