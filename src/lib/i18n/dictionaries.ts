import en from '@/lib/i18n/locales/en.json';
import ar from '@/lib/i18n/locales/ar.json';
import ml from '@/lib/i18n/locales/ml.json';
import { LOCALE_VALUES } from '@/server/db/schema/enums';

export type Locale = (typeof LOCALE_VALUES)[number];
export const LOCALES = LOCALE_VALUES;
export const DEFAULT_LOCALE: Locale = 'en';

export const LOCALE_LABELS: Record<Locale, string> = {
  en: 'English',
  ar: 'العربية',
  ml: 'മലയാളം',
};

export const RTL_LOCALES: readonly Locale[] = ['ar'];

// Lives here (not server.ts) so the client-side LocaleProvider can import
// it without dragging `next/headers` into a Client Component's bundle —
// only `getServerLocale`/`dirForLocale` in server.ts need that import,
// and only RootLayout (a Server Component) ever calls those.
export const LOCALE_COOKIE = 'locale';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- nested JSON dictionary, shape enforced by en.json being every other locale's source of truth
export const DICTIONARIES: Record<Locale, any> = { en, ar, ml };

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (LOCALE_VALUES as readonly string[]).includes(value);
}
