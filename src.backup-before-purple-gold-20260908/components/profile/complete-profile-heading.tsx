'use client';

import { useTranslations } from '@/lib/i18n/context';

// Registration Phase 8.1 — same "heading moves into its own client
// component" pattern as DirectoryHeading; the page stays a Server
// Component for its session redirect + metadata.
export function CompleteProfileHeading() {
  const { t } = useTranslations();
  return (
    <>
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">{t('completeProfile.heading')}</h1>
      <p className="mt-1 text-text-secondary">{t('completeProfile.subheading')}</p>
    </>
  );
}
