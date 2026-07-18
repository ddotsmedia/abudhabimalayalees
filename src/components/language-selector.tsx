'use client';

import { Globe } from 'lucide-react';
import { useTranslations } from '@/lib/i18n/context';
import { LOCALES, LOCALE_LABELS } from '@/lib/i18n/dictionaries';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';

// Registration Phase 8.1 task 3 — globe icon + dropdown (English /
// العربية / മലയാളം), used in both the desktop and mobile SiteHeader.
export function LanguageSelector({ className }: { className?: string }) {
  const { locale, setLocale, t } = useTranslations();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t('common.language')}
        className={`flex size-8 items-center justify-center rounded-lg text-foreground/70 outline-none transition-colors hover:bg-muted hover:text-foreground ${className ?? ''}`}
      >
        <Globe className="size-4.5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {LOCALES.map((code) => (
          <DropdownMenuItem key={code} onClick={() => setLocale(code)} className={locale === code ? 'font-semibold text-gold' : ''}>
            {LOCALE_LABELS[code]}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
