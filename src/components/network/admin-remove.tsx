'use client';

import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { trpc } from '@/lib/trpc/client';
import { ConfirmDelete } from '@/components/network/confirm-delete';

/** Admins only. The server checks the role again. */
export function NetworkRemove({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const hide = trpc.network.adminHide.useMutation({ onSuccess: () => { toast.success('Removed from the network.'); router.push('/network'); router.refresh(); }, onError: () => toast.error('Could not remove. Please try again.') });
  return <ConfirmDelete title="Admin: remove from network" warning={`${name} will disappear from the network until they send the profile again and you approve it.`} word="REMOVE" button="Remove this profile" busy={hide.isPending} onConfirm={() => hide.mutate({ id })} />;
}
