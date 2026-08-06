import en from '@/lib/i18n/locales/en.json';

// English-only site — the multi-locale switcher (English/العربية/
// മലയാളം, Registration Phase 8.1) was removed; see
// language-selector.tsx's own deletion. This module used to derive
// `Locale` from the DB's `LOCALE_VALUES` enum (`en`/`ar`/`ml`,
// src/server/db/schema/enums.ts) so `user_preferences.locale` and this
// dictionary stayed in sync. That enum is deliberately left untouched
// here (this app's session rules require additive-only migrations, and
// dropping enum values isn't additive) but is no longer read by this
// module at all — `isLocale` below only ever accepts `'en'`, so a
// legacy 'ar'/'ml' row or cookie from before this change is simply
// ignored and falls back to English, same as any other unrecognized
// value.
export type Locale = 'en';
export const LOCALES: readonly Locale[] = ['en'];
export const DEFAULT_LOCALE: Locale = 'en';

export const LOCALE_LABELS: Record<Locale, string> = {
  en: 'English',
};

export const RTL_LOCALES: readonly Locale[] = [];

// Lives here (not server.ts) so the client-side LocaleProvider can import
// it without dragging `next/headers` into a Client Component's bundle —
// only `getServerLocale`/`dirForLocale` in server.ts need that import,
// and only RootLayout (a Server Component) ever calls those.
export const LOCALE_COOKIE = 'locale';

export const DICTIONARIES: Record<Locale, typeof en> = { en };

export function isLocale(value: string | undefined | null): value is Locale {
  return value === 'en';
}
