# next.config.js vs next.config.ts — reconciliation report (step 1, report only)

Date: 2026-12-08. Nothing here is applied yet.

## Finding
Next.js loads `next.config.js` first. The repo has both. `next.config.js` (added with the Docker build) contains only
`output: 'standalone'`, `typescript.ignoreBuildErrors`, `eslint.ignoreDuringBuilds` and — since #81 — the two legal redirects.
**Every setting in `next.config.ts` is ignored in production.** (`.ts.backup`/`.backup2` are stale copies; ignore.)

Verified on production (read-only GETs, 2026-12-08): `/llh-registration` → 404 (the .ts 301 is not live); every page,
including `/directory`, `/business-directory`, `/classifieds`, `/`, returns Next's default
`Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate`.

## Settings in the .ts that the .js lacks

| # | Setting (.ts) | What it does | Risk if enabled | Production behaviour that would change | Order |
|---|---|---|---|---|---|
| 1 | redirect `/llh-registration` → `/adm-llh-privilege-card` (301) | old URL lands on the privilege card page | none; page exists | `/llh-registration`: 404 → 301 | 1 (safest) |
| 2 | `headers()`: `/dashboard/:path*`, `/profile/:path*`, `/admin/:path*` → `private, no-cache` | allows browser to store but forces revalidation | low: weaker than today's `no-store` (back/forward cache may show a stale logged-in page) | those three trees: `no-store` → `private, no-cache`. These routes redirect to login when logged out | 2 (or skip: today's header is stricter) |
| 3 | `images.deviceSizes: [400, 800, 1200]` | srcset widths used by `next/image` (34 files use it) | medium: `/_next/image` is already live with Next defaults (640…3840); changing widths changes every image URL and cache key, cold-cache optimisation load (sharp) after deploy; `imageSizes` stays default | all `next/image` srcsets; first requests re-optimise | 3 |
| 4 | `images.formats: [avif, webp]` | serve AVIF to browsers that accept it | medium: AVIF encoding is much slower/CPU heavy than WebP (default is WebP only); first-hit latency, risk of `/_next/image` timeouts on a small container | image bytes smaller, CPU spike on cold cache | 4, only after canary on 3 |
| 5 | `headers()`: `/directory/:path*`, `/business-directory/:path*` → `public, max-age=3600, must-revalidate`; `/classifieds` → `public, max-age=300` | lets nginx/CDN/browser cache pages for 1 h / 5 min | **HIGH**: these pages render per viewer (session read server-side; profile visibility masking, wishlist heart, "restricted" profiles, hidden contact info). A shared cache could serve one viewer's page to another; a 1 h stale window hides new moderation/removals and visibility changes | the 3 trees would stop being `no-store`; nginx may start caching | **do NOT adopt as written**; needs `private` or cache only after pages are made viewer-independent |
| 6 | `outputFileTracingRoot: path.join(__dirname)` | pins the file-tracing root | low | standalone trace root; none expected (flat repo) | 5 (optional) |
| 7 | `withBundleAnalyzer` (enabled only with `ANALYZE=true`) | dev tool | none in prod; keeps a devDependency import in the config | none | 6 (optional) |
| 8 | `experimental: {}` | empty | none | none | skip |

Settings only in the .js that must be kept: `output: 'standalone'` (Docker image), `typescript.ignoreBuildErrors`, `eslint.ignoreDuringBuilds`, the legal redirects.

## Proposed step 2 (after your approval)
One PR, merging into a single `next.config.ts` is NOT proposed (it would also need `output: 'standalone'` and the build flags; and loading `.ts` adds build risk). Instead: keep `next.config.js` as the only config, delete `next.config.ts` and the two backups, and port settings one at a time, each with a CI test:
1. `/llh-registration` 301 (+ test).
2. Skip item 2 unless you want `private, no-cache` (current `no-store` is safer).
3. Item 5: do not port; replace with nothing (documented decision), or a `private` variant if you want browser caching.
4. Image widths (3) then formats (4): CI test that `/_next/image?url=…&w=…` returns 200 + correct content-type; production canary after deploy — logo + 3 listing images load, no `/_next/image` hang, response time of a cold `/_next/image` under 2 s; roll back on any failure.
5. Production canary for cache headers after deploy: `Cache-Control` on `/`, `/directory`, `/business-directory`, `/classifieds`, `/dashboard` (redirect), `/admin` (redirect).

Note the historic comments in the .ts mention "Optimization Phase 2/4" intentions; those phases were never live on the Docker host.
