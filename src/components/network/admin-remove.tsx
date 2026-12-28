'use client';

import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { trpc } from '@/lib/trpc/client';

/** Admins only. The server checks the role again. */
export function NetworkRemove({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const hide = trpc.network.adminHide.useMutation({ onSuccess: () => { toast.success('Removed from the network.'); router.refresh(); }, onError: () => toast.error('Could not remove. Please try again.') });
  return (
    <button type="button" disabled={hide.isPending} onClick={() => { if (window.confirm(`Remove ${name} from the network?`)) hide.mutate({ id }); }} className="mt-2 min-h-11 text-sm font-semibold text-[#a11d1d] underline">
      Remove (admin)
    </button>
  );
}
