'use client';

import { useTranslations } from '@/lib/i18n/context';

// Registration Phase 8.2 — visually hidden until focused (WCAG 2.4.1
// Bypass Blocks). Every page in scope renders a `<main id="main-content">`
// as the target; this link is the very first focusable element in
// `<body>`, ahead of SiteHeader's own nav.
export function SkipToContentLink() {
  const { t } = useTranslations();
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-50 focus:rounded-lg focus:bg-gold focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-foreground focus:outline-none focus:ring-3 focus:ring-ring/50"
    >
      {t('common.skipToContent')}
    </a>
  );
}
