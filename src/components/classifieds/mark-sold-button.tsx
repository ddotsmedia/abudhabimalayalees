'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';

export function MarkSoldButton({ id }: { id: string }) {
  const router = useRouter();
  const [done, setDone] = useState(false);
  const markSold = trpc.classifieds.markSold.useMutation({
    onSuccess: () => {
      setDone(true);
      router.refresh();
    },
  });

  if (done) {
    return (
      <span className="flex items-center gap-1.5 text-sm text-text-secondary">
        <CheckCircle2 className="size-4 text-gold" />
        Marked as sold
      </span>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        variant="outline"
        disabled={markSold.isPending}
        onClick={() => {
          if (confirm('Mark this listing as sold? It will no longer show up in search.')) {
            markSold.mutate({ id });
          }
        }}
      >
        {markSold.isPending ? 'Updating...' : 'Mark as sold'}
      </Button>
      {markSold.error && <p className="text-sm text-error">{markSold.error.message}</p>}
    </div>
  );
}
