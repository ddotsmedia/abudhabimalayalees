'use client';

import { usePathname } from 'next/navigation';
import { ThemeProvider as NextThemesProvider } from 'next-themes';

// Registration Phase 8.3 task 4 — `defaultTheme="system"` +
// `enableSystem` is next-themes' own built-in "detect prefers-color-
// scheme on first load, let a manual toggle override it" behavior;
// no custom media-query code needed. Persistence (task 1's "via
// localStorage") is also next-themes' own default — it reads/writes its
// own `theme` localStorage key. `attribute="class"` targets the same
// `.dark` class this app's globals.css already keys every dark-mode
// CSS variable off of (`@custom-variant dark (&:is(.dark *));`), which
// existed since the Phase 0 scaffold but was never reachable until now.
// The v2 design has light colours only, so v2 pins the light theme whatever the visitor's saved or system setting is.
export function ThemeProvider({ children, forcedTheme }: { children: React.ReactNode; forcedTheme?: 'light' }) {
  // The admin panel has one light design, whichever site design is on.
  const isAdmin = usePathname()?.startsWith('/admin');
  return (
    <NextThemesProvider attribute="class" defaultTheme="system" enableSystem forcedTheme={isAdmin ? 'light' : forcedTheme}>
      {children}
    </NextThemesProvider>
  );
}
