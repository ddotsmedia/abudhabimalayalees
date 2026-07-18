'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authClient } from '@/lib/auth-client';
import { trpc } from '@/lib/trpc/client';
import { DICTIONARIES, DEFAULT_LOCALE, RTL_LOCALES, isLocale, type Locale } from '@/lib/i18n/dictionaries';
import { LOCALE_COOKIE } from '@/lib/i18n/server';

const LOCALE_STORAGE_KEY = 'adm_locale';
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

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

type LocaleContextValue = {
  locale: Locale;
  dir: 'rtl' | 'ltr';
  setLocale: (locale: Locale) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

// Registration Phase 8.1 — client-side locale state. `initialLocale`
// comes from the request cookie read server-side in RootLayout, so the
// very first paint already has the right text/direction. Persistence
// has three layers, cheapest first: localStorage (always, written by
// `setLocale`), a `locale` cookie (so the *next* SSR response starts
// correct instead of flashing English/LTR for a beat), and — only once
// a session exists — a `user_preferences` DB row.
//
// The active locale is a *derived* value, not something an effect
// pushes into state: `manualOverride` (set only by `setLocale`, i.e. the
// user's own action this session) wins if present, else the signed-in
// user's DB preference once it loads, else the SSR-provided
// `initialLocale`. Deriving it inline avoids setState-from-effect
// entirely — this project's eslint-plugin-react-hooks config flags that
// pattern (`react-hooks/set-state-in-effect`) even for legitimate
// "apply async data once it arrives" cases, so the fix is to not need
// the effect at all rather than suppress the rule. See BLOCKERS.md for
// why this is a custom context and not next-intl/i18next.
export function LocaleProvider({ initialLocale, children }: { initialLocale: Locale; children: React.ReactNode }) {
  const [manualOverride, setManualOverride] = useState<Locale | null>(null);
  const { data: session } = authClient.useSession();
  const storedPreference = trpc.profile.getLocalePreference.useQuery(undefined, { enabled: !!session?.user });
  const updatePreference = trpc.profile.updateLocalePreference.useMutation();

  const storedLocale = session?.user && isLocale(storedPreference.data?.locale) ? storedPreference.data.locale : null;
  const locale: Locale = manualOverride ?? storedLocale ?? initialLocale;
  const dir = RTL_LOCALES.includes(locale) ? 'rtl' : 'ltr';

  // Mutating the DOM directly, not React state — not subject to the
  // set-state-in-effect rule above.
  useEffect(() => {
    document.documentElement.dir = dir;
    document.documentElement.lang = locale;
  }, [locale, dir]);

  const setLocale = useCallback(
    (next: Locale) => {
      setManualOverride(next);
      localStorage.setItem(LOCALE_STORAGE_KEY, next);
      document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${COOKIE_MAX_AGE_SECONDS}; SameSite=Lax`;
      if (session?.user) updatePreference.mutate({ locale: next });
    },
    [session, updatePreference]
  );

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      const raw = resolve(DICTIONARIES[locale], key) ?? resolve(DICTIONARIES[DEFAULT_LOCALE], key) ?? key;
      return applyVars(raw, vars);
    },
    [locale]
  );

  return <LocaleContext.Provider value={{ locale, dir, setLocale, t }}>{children}</LocaleContext.Provider>;
}

export function useTranslations() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useTranslations must be used within LocaleProvider');
  return ctx;
}
