// Algolia Search Engine (BLOCKERS.md #248) — the client-safe half of
// src/lib/algolia.ts. Deliberately a SEPARATE file, not a re-export
// from that one: src/lib/algolia.ts imports `@/server/db` (a real
// Postgres connection, server-only), so any client component importing
// it would either break the client bundle or silently pull server-only
// code across the boundary. This file only ever reads the two
// NEXT_PUBLIC_ vars (inlined into the client bundle by Next.js, same
// posture as NEXT_PUBLIC_MAPBOX_TOKEN/NEXT_PUBLIC_HCAPTCHA_SITE_KEY) —
// safe to import from any 'use client' component.
export const ALGOLIA_CLIENT_INDICES = {
  businesses: 'abudhabimalayalees_businesses',
  jobs: 'abudhabimalayalees_jobs',
  profiles: 'abudhabimalayalees_profiles',
} as const;

export function isAlgoliaConfiguredClient(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_ALGOLIA_APP_ID && process.env.NEXT_PUBLIC_ALGOLIA_SEARCH_API_KEY);
}
