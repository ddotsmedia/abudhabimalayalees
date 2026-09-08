import { DICTIONARIES, DEFAULT_LOCALE, type Locale } from '@/lib/i18n/dictionaries';

// SEO Phase 7.1 — extracted from context.tsx's own inline `resolve`/
// `applyVars`/`t` so a Server Component (no `LocaleProvider`, no request
// for `next/headers` in a client bundle) can translate a string too.
// `context.tsx`'s `useTranslations().t` now just calls this with its own
// `locale` — same lookup, same fallback-to-English-then-raw-key
// behavior, one implementation instead of two that could drift apart.
type Dictionary = (typeof DICTIONARIES)[Locale];

function resolve(dict: Dictionary, key: string): string | undefined {
  return key.split('.').reduce<unknown>((acc, part) => {
    if (acc && typeof acc === 'object' && part in acc) return (acc as Record<string, unknown>)[part];
    return undefined;
  }, dict) as string | undefined;
}

function applyVars(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match));
}

export function translate(locale: Locale, key: string, vars?: Record<string, string | number>): string {
  const raw = resolve(DICTIONARIES[locale], key) ?? resolve(DICTIONARIES[DEFAULT_LOCALE], key) ?? key;
  return applyVars(raw, vars);
}
