'use client';

import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { TEAL } from '@/components/business-directory/advanced-business-card';

// Deferred-items follow-up -- "Download as PDF" button. Same
// fetch-then-Blob-download pattern as export-profile-dropdown.tsx's own
// `onExport` (this app's one existing base64-PDF download flow) -- a
// one-shot `utils.<router>.<query>.fetch()` call on click, not a
// subscribed `useQuery`.
export function ComparisonPdfButton({ businessIds }: { businessIds: string[] }) {
  const utils = trpc.useUtils();
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onDownload() {
    setError(null);
    setDownloading(true);
    try {
      const file = await utils.comparison.exportComparisonPdf.fetch({ businessIds });
      const blob = new Blob([Uint8Array.from(atob(file.content), (c) => c.charCodeAt(0))], { type: file.mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError('Could not generate the PDF.');
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button type="button" variant="outline" disabled={downloading} onClick={onDownload} className="gap-1.5" style={{ borderColor: TEAL, color: TEAL }}>
        {downloading ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
        {downloading ? 'Generating...' : 'Download as PDF'}
      </Button>
      {error && <p className="text-xs text-error">{error}</p>}
    </div>
  );
}
