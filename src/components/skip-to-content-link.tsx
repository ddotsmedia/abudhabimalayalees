'use client';

import { useTranslations } from '@/lib/i18n/context';

// Registration Phase 8.2 — visually hidden until focused (WCAG 2.4.1
// Bypass Blocks); the very first focusable element in `<body>`, ahead of SiteHeader's own nav.
// Most pages render `<main id="main-content">`, but not all (v1 and v2 layouts differ), so the click
// resolves the target at run time: #main-content, else the page's <main>/[role=main] (given that id),
// else the first <h1>. The link therefore never dead-ends.
export function SkipToContentLink() {
  const { t } = useTranslations();
  return (
    <a
      href="#main-content"
      onClick={(e) => {
        const target = (document.getElementById('main-content') ?? document.querySelector<HTMLElement>('main, [role="main"]') ?? document.querySelector<HTMLElement>('h1')) as HTMLElement | null;
        if (!target) return;
        e.preventDefault();
        if (!target.id) target.id = 'main-content';
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        target.focus();
        target.scrollIntoView();
      }}
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-50 focus:rounded-lg focus:bg-gold focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-gold-foreground focus:outline-none focus:ring-3 focus:ring-ring/50"
    >
      {t('common.skipToContent')}
    </a>
  );
}
