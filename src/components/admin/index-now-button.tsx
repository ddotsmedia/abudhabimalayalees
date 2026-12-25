'use client';

import { toast } from 'sonner';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';

export function IndexNowButton() {
  const send = trpc.seo.tellSearchEngines.useMutation({
    onSuccess: (r) => (r.ok ? toast.success(`Sent ${r.sent} pages to Bing`) : toast.error('Bing did not accept the pages. It works only on the live website; try again later.')),
    onError: () => toast.error('Could not send. Please try again.'),
  });
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-4">
      <p className="min-w-0 flex-1 basis-64 text-sm">Tell Bing about all public pages now. Newly approved posts are sent automatically.</p>
      <Button className="min-h-11" disabled={send.isPending} onClick={() => send.mutate()}>{send.isPending ? 'Sending...' : 'Send all pages to Bing'}</Button>
    </div>
  );
}
