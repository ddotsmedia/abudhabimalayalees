import { cookies } from 'next/headers';
import { DEFAULT_LOCALE, isLocale, RTL_LOCALES, type Locale } from '@/lib/i18n/dictionaries';

export const LOCALE_COOKIE = 'locale';

// Reads the locale straight from the request cookie in a Server
// Component (RootLayout) — deliberately not Edge middleware. Reading
// the session cookie in middleware already broke this app's Drizzle
// setup once (see BLOCKERS.md #17); a plain `next/headers` cookie read
// here carries none of that risk and gives the root `<html dir>` the
// correct value on the very first server-rendered response, with no
// flash of the wrong direction.
export async function getServerLocale(): Promise<Locale> {
  const store = await cookies();
  const value = store.get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export function dirForLocale(locale: Locale): 'rtl' | 'ltr' {
  return RTL_LOCALES.includes(locale) ? 'rtl' : 'ltr';
}
