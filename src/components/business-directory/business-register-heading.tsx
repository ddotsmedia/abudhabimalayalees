'use client';

import { useTranslations } from '@/lib/i18n/context';

// Registration Phase 8.1 — same "heading moves into its own client
// component" pattern as DirectoryHeading/CompleteProfileHeading.
export function BusinessRegisterHeading() {
  const { t } = useTranslations();
  return (
    <>
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">{t('businessRegister.heading')}</h1>
      <p className="mt-1 text-text-secondary">{t('businessRegister.subheading')}</p>
    </>
  );
}
