'use client';

import type { ComponentType } from 'react';
import { useState } from 'react';
import { Download, Loader2, FileText, FileJson, IdCard } from 'lucide-react';
// react-icons/fa, not lucide — lucide-react ships zero brand icons (see
// social-icons.tsx, Registration Phase 6.4); reused here rather than a
// second brand-icon import for the same platform.
import { FaLinkedin } from 'react-icons/fa';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';

const FORMAT_OPTIONS: { format: 'pdf' | 'json' | 'vcard' | 'linkedin'; label: string; icon: ComponentType<{ className?: string }> }[] = [
  { format: 'pdf', label: 'PDF Resume', icon: FileText },
  // Phase 2.2's JSON export was flat ATS-shaped text; Phase 2.3 replaced
  // it with real schema.org Person JSON-LD, so the label no longer
  // claims "LinkedIn" for this option — that's the new dedicated format
  // below instead.
  { format: 'json', label: 'JSON-LD (Portable Data)', icon: FileJson },
  { format: 'vcard', label: 'vCard (Contact)', icon: IdCard },
  { format: 'linkedin', label: 'LinkedIn (Copy/Paste)', icon: FaLinkedin },
];

// Profile Enhancement Phase 2.2 task 5 — "/dashboard/profile shows
// 'Export As' dropdown." Same reconciliation every prior phase in this
// track already made: `/dashboard/profile` isn't a real nested route,
// it's `dashboard-view.tsx`'s own 'profile' tab — placed there,
// alongside Phase 1.4/1.5's EngagementMetricsCard/NextStepsNudge.
export function ExportProfileDropdown() {
  const utils = trpc.useUtils();
  const [downloading, setDownloading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onExport = async (format: (typeof FORMAT_OPTIONS)[number]['format']) => {
    setError(null);
    setDownloading(format);
    try {
      // `.fetch()` — tRPC React Query utils' own imperative one-shot
      // query call (goes through the same queryClient as every
      // `useQuery` in this app, just without subscribing a component to
      // the result) — not `useQuery` itself, since this only ever runs
      // on a click, never on mount.
      const file = await utils.profile.exportProfile.fetch({ format });
      const blob =
        file.encoding === 'base64'
          ? new Blob([Uint8Array.from(atob(file.content), (c) => c.charCodeAt(0))], { type: file.mimeType })
          : new Blob([file.content], { type: file.mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not export your profile.');
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button type="button" variant="outline" disabled={downloading != null} className="self-start">
              {downloading ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
              {downloading ? 'Exporting...' : 'Export As'}
            </Button>
          }
        />
        <DropdownMenuContent align="start">
          {FORMAT_OPTIONS.map(({ format, label, icon: Icon }) => (
            <DropdownMenuItem key={format} onClick={() => onExport(format)}>
              <Icon className="size-4" />
              {label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}
