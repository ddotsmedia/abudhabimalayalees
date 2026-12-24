'use client';

import { useState } from 'react';
import { Download, Table2 } from 'lucide-react';
import { toast } from 'sonner';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';

type List = 'group-members' | 'llh-card' | 'website-accounts' | 'businesses';

/** Downloads the complete list, or the one the status names, not only the page or search on screen. */
export function ExportButtons({ list, status, statusLabel }: { list: List; status?: 'pending' | 'contacted' | 'completed' | 'rejected'; statusLabel?: string }) {
  const [all, setAll] = useState(false);
  const only = all ? undefined : status;
  const exportList = trpc.adminExports.registrations.useMutation({
    onSuccess: (file) => {
      const blob = new Blob([Uint8Array.from(atob(file.base64), (c) => c.charCodeAt(0))], { type: file.mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.filename;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`${file.count} ${file.count === 1 ? 'record' : 'records'} exported`);
    },
    onError: () => toast.error('Export failed. Please try again.'),
  });
  const busy = (format: 'csv' | 'excel') => exportList.isPending && exportList.variables?.format === format;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {status && (
        <select aria-label="What to export" value={all ? 'all' : 'one'} onChange={(e) => setAll(e.target.value === 'all')} className="h-9 rounded-lg border border-border bg-card px-2 text-sm">
          <option value="one">{statusLabel} only</option>
          <option value="all">Everyone</option>
        </select>
      )}
      <Button variant="outline" disabled={exportList.isPending} onClick={() => exportList.mutate({ list, format: 'excel', status: only })}>
        <Table2 className="size-3.5" />
        {busy('excel') ? 'Exporting...' : 'Export Excel'}
      </Button>
      <Button variant="outline" disabled={exportList.isPending} onClick={() => exportList.mutate({ list, format: 'csv', status: only })}>
        <Download className="size-3.5" />
        {busy('csv') ? 'Exporting...' : 'Export CSV'}
      </Button>
    </div>
  );
}
