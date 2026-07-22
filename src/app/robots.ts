import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/sitemap';

// Business Directory Phase 13.2 task 3 — `robots.txt` via Next's
// native `src/app/robots.ts` (`MetadataRoute.Robots`) convention, auto
// -served at `/robots.txt`. Points at both `/sitemap.xml` (task 1's
// combined sitemap) and `/sitemap_index.xml` (task 2's hand-rolled
// per-type index) — Next's `sitemap` field accepts an array, so both
// are independently discoverable by any crawler, per the brief's own
// explicit ask. Allows everything except `/admin` and `/dashboard` —
// this app's own real private surfaces (auth-gated account/business-
// owner areas), the same routes every existing `middleware.ts`/layout
// guard in this app already treats as non-public.
export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin', '/dashboard', '/account', '/api'],
    },
    sitemap: [`${siteUrl}/sitemap.xml`, `${siteUrl}/sitemap_index.xml`],
    host: siteUrl,
  };
}
