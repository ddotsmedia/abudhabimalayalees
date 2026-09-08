'use client';

import { useTranslations } from '@/lib/i18n/context';

// Registration Phase 8.1 — the page itself (`/directory/page.tsx`) stays
// a Server Component for its `metadata` export; translated text needs
// the client-side locale context, so just the heading moves into its
// own small client component rather than converting the whole page.
export function DirectoryHeading() {
  const { t } = useTranslations();
  return (
    <>
      <h1 className="font-heading text-3xl font-semibold text-foreground sm:text-4xl">{t('directory.heading')}</h1>
      <p className="mt-2 text-text-secondary">{t('directory.subheading')}</p>
    </>
  );
}
