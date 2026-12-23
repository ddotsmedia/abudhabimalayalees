'use client';

import { Download, Table2 } from 'lucide-react';
import { toast } from 'sonner';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';

type List = 'group-members' | 'llh-card' | 'website-accounts' | 'businesses';

/** Downloads the complete list, not only the page or search on screen. */
export function ExportButtons({ list }: { list: List }) {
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
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" disabled={exportList.isPending} onClick={() => exportList.mutate({ list, format: 'excel' })}>
        <Table2 className="size-3.5" />
        {busy('excel') ? 'Exporting...' : 'Export Excel'}
      </Button>
      <Button variant="outline" disabled={exportList.isPending} onClick={() => exportList.mutate({ list, format: 'csv' })}>
        <Download className="size-3.5" />
        {busy('csv') ? 'Exporting...' : 'Export CSV'}
      </Button>
    </div>
  );
}
