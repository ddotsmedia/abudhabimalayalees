import Link from 'next/link';
import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { getPageMetadata } from '@/lib/metadata';
import { getUiVersion } from '@/lib/ui-version';
import { v2FontVars } from '@/components/v2/fonts';

// SEO Phase 1.3 — a real Next.js behavior discovered while verifying this
// phase's own canonical work: whenever a page component calls the real
// `notFound()` (every detail page in this app does, e.g. `if (!job)
// notFound();`), Next substitutes its "error convention" metadata
// resolution for that render — which walks up looking for the nearest
// `not-found.tsx` segment's own `metadata` export, NOT the originating
// page's `generateMetadata` result (confirmed directly in
// node_modules/next/dist/lib/metadata/resolve-metadata.js: `errorMetadataItem`
// replaces the leaf segment's own metadata item when `errorConvention` is
// set). This app had NO `not-found.tsx` at all before this file, at any
// segment — so every real 404 (e.g. `/jobs/<bad-id>`) was silently falling
// back through the layout chain to the ROOT layout's own metadata, i.e. the
// HOMEPAGE's title/twitter/canonical. That's exactly the "canonical points
// at the wrong target" bug this phase's own brief warns against — worse
// than a detail page canonicalizing to its own list page, since it was
// happening on every single 404 across the whole app.
//
// This also means `getPageMetadata`'s own 'notFound' pageType branch (added
// Phase 1.1, extended 1.2/1.3) has been effectively unreachable dead code
// for every one of these detail pages' actual `generateMetadata` early
// returns, whenever the page component's own later `notFound()` call also
// fires (which it always does) — the early-return metadata object IS
// computed, but Next discards it in favor of the error-convention resolution
// this file now provides instead. See BLOCKERS.md.
//
// `robots: { index: false, follow: false }` on top of the 'notFound'
// branch's own `alternates: null` (see metadata.ts's own comment on why
// that field is explicitly `null`, not omitted) — a 404 should never be
// indexed at all, belt-and-suspenders with the explicit no-canonical.
export const metadata: Metadata = {
  ...getPageMetadata({ pageType: 'notFound', entityLabel: 'Page' }),
  robots: { index: false, follow: false },
};

export default async function GlobalNotFound() {
  if ((await getUiVersion()) === 'v2') {
    return (
      <>
        <SiteHeader />
        <main id="main-content" className={`${v2FontVars} flex flex-1 flex-col items-center justify-center gap-4 bg-v2-ground px-6 py-24 text-center text-v2-ink`}>
          <h1 className="v2-head text-3xl font-extrabold sm:text-4xl">Page not found</h1>
          <p className="max-w-md text-v2-muted">The page you&apos;re looking for doesn&apos;t exist or may have been removed.</p>
          <Link href="/" className="inline-flex min-h-11 items-center rounded-[10px] bg-v2-brand px-5 text-sm font-semibold text-white hover:bg-v2-brand-hover">
            Back to homepage
          </Link>
        </main>
        <SiteFooter />
      </>
    );
  }
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col items-center justify-center gap-4 bg-background px-4 py-24 text-center">
        <h1 className="font-heading text-3xl font-semibold text-foreground sm:text-4xl">Page not found</h1>
        <p className="max-w-md text-text-secondary">
          The page you&apos;re looking for doesn&apos;t exist or may have been removed.
        </p>
        <Link href="/" className="rounded-full bg-gold px-5 py-2 text-sm font-medium text-gold-foreground hover:bg-gold/85">
          Back to homepage
        </Link>
      </main>
      <SiteFooter />
    </>
  );
}
