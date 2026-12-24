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
//
// SEO Phase 3.2 additions (see BLOCKERS.md #178-#180):
// - `crawlDelay: 1` on the `*` rule — a real, natively typed field on
//   `MetadataRoute.Robots` (`node_modules/next/dist/lib/metadata/types
//   /metadata-interface.d.ts`), renders as a genuine `Crawl-delay: 1`
//   line in the served output.
// - `rules` is now an array: the `*` rule plus a short, explicitly-
//   named list of well-known aggressive/low-value SEO-scraper bots
//   (MJ12bot, AhrefsBot, SemrushBot, DotBot) fully disallowed. These
//   are commonly blocked by sites wanting to reduce scrape load from
//   backlink/SEO-metric crawlers that aren't real search engines and
//   aren't needed for this app's own indexing — not an attempt at an
//   exhaustive bot-blocklist, which is genuinely out of scope here.
// - `disallow` list, `sitemap`, and `host` are unchanged — this phase
//   doesn't touch them (the brief's own sitemap-reference ask is
//   already satisfied by the existing dual-sitemap list above).
const PRIVATE = ['/admin', '/dashboard', '/account', '/api'];

// Named so the site can appear in AI answers (ChatGPT, Claude, Perplexity, Gemini, Copilot, Apple). A named bot
// ignores the `*` rule, so the private paths are repeated for them. Members' details are never on public pages.
const AI_CRAWLERS = [
  'OAI-SearchBot', 'ChatGPT-User', 'GPTBot', 'Claude-SearchBot', 'Claude-User', 'ClaudeBot',
  'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended',
];

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: PRIVATE,
        crawlDelay: 1,
      },
      { userAgent: AI_CRAWLERS, allow: '/', disallow: PRIVATE },
      { userAgent: 'MJ12bot', disallow: '/' },
      { userAgent: 'AhrefsBot', disallow: '/' },
      { userAgent: 'SemrushBot', disallow: '/' },
      { userAgent: 'DotBot', disallow: '/' },
    ],
    sitemap: [`${siteUrl}/sitemap.xml`, `${siteUrl}/sitemap_index.xml`],
    host: siteUrl,
  };
}
