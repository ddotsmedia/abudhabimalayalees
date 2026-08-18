'use client';

import { useSyncExternalStore } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';

const noopSubscribe = () => () => {};

// Registration Phase 8.3 task 1 — moon/sun toggle in SiteHeader (desktop
// + mobile, same placement Phase 8.1's LanguageSelector used before it
// was removed for the English-only site). `resolvedTheme`
// (not `theme`) is what actually reflects "system" after next-themes
// resolves it against the OS preference — toggling should flip *away*
// from whatever is currently rendered, not from the literal (possibly
// "system") theme value. `mounted` guards against a hydration mismatch
// (the server has no OS preference to render from) via
// `useSyncExternalStore`'s server/client snapshot split rather than a
// `useEffect` + `setState` — same reasoning as Phase 8.1's
// `LocaleProvider` for why this repo's eslint-hooks config rules that
// pattern out even for this legitimate case.
export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );

  const isDark = mounted && resolvedTheme === 'dark';

  return (
    <button
      type="button"
      aria-label={mounted ? (isDark ? 'Switch to light mode' : 'Switch to dark mode') : 'Toggle color theme'}
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      className={`flex size-8 items-center justify-center rounded-lg text-foreground/70 outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 ${className ?? ''}`}
    >
      {mounted && isDark ? <Sun className="size-4.5" /> : <Moon className="size-4.5" />}
    </button>
  );
}
