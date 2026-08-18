import { cookies } from 'next/headers';
import { DEFAULT_LOCALE, isLocale, RTL_LOCALES, LOCALE_COOKIE, type Locale } from '@/lib/i18n/dictionaries';

// Reads the locale straight from the request cookie in a Server
// Component (RootLayout) — deliberately not Edge middleware. Reading
// the session cookie in middleware already broke this app's Drizzle
// setup once (see BLOCKERS.md #17); a plain `next/headers` cookie read
// here carries none of that risk and gives the root `<html dir>` the
// correct value on the very first server-rendered response, with no
// flash of the wrong direction.
//
// SEO Phase 7.1 — `queryOverride` is a real, optional param (a page's own
// `?lang=` search param, read by that page's own `page.tsx`/
// `generateMetadata` and passed in here), NOT read from `next/headers`
// itself — a request-scoped override that originally supported
// hreflang's alternate-URL scheme for `ar`/`ml` (see BLOCKERS.md for why
// this app used `?lang=` query params rather than `/en//ar//ml/` path
// prefixes). Now that the site is English-only (multi-locale switcher
// removed, dictionaries.ts's own `isLocale` only ever accepts `'en'`),
// this is effectively inert — `?lang=ar` and `?lang=ml` no longer
// override anything and just fall through to the cookie/default below —
// left in place rather than ripped out since it's harmless and the
// call sites (page.tsx/generateMetadata) still pass it through.
export async function getServerLocale(queryOverride?: string): Promise<Locale> {
  if (isLocale(queryOverride)) return queryOverride;
  const store = await cookies();
  const value = store.get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export function dirForLocale(locale: Locale): 'rtl' | 'ltr' {
  return RTL_LOCALES.includes(locale) ? 'rtl' : 'ltr';
}
