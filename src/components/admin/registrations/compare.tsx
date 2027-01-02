'use client';

import { toast } from 'sonner';
import { trpc } from '@/lib/trpc/client';
import { formatMemberNo } from '@/lib/member-number';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Facts, LABEL, PANEL, useReload, type Kind } from './shared';

/** Registrations with the same name or WhatsApp number, side by side. */
export function Compare({ kind, id, onClose }: { kind: Kind; id: string; onClose: () => void }) {
  const reload = useReload();
  const list = trpc.registrationsAdmin.duplicates.useQuery({ kind, id });
  const move = trpc.registrationsAdmin.move.useMutation({
    onSuccess: ({ count }, { to }) => { toast.success(`${count} moved to ${LABEL[to]}`); reload(); onClose(); },
    onError: () => toast.error('Could not save. Please try again.'),
  });
  const distinct = trpc.registrationsAdmin.differentPeople.useMutation({ onSettled: reload });
  const people = list.data ?? [];
  const same = (key: 'fullName' | 'whatsappNumber') => people.length > 1 && new Set(people.map((p) => p[key].trim().replace(/\s+/g, ' ').toLowerCase())).size === 1;
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={`${PANEL} sm:max-w-4xl`} data-testid="compare">
        <DialogTitle>Compare duplicates</DialogTitle>
        <p className="mt-1 pr-10 text-sm text-text-secondary">{list.error ? 'Could not load. Please close this and try again.' : !list.data ? 'Loading...' : same('whatsappNumber') ? 'The same WhatsApp number was used.' : same('fullName') ? 'The same name, with different WhatsApp numbers. They may be two different people.' : 'The name or the WhatsApp number is the same.'}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {people.map((p) => (
            <div key={p.id} data-testid="compare-person" className="flex flex-col gap-3 rounded-2xl border border-border p-4">
              <div>
                <p className="text-sm font-semibold text-[#1f4fd8]">{p.memberNo ? formatMemberNo(p.memberNo) : 'No member number'} · {LABEL[p.status]}</p>
                <p className="text-lg font-bold break-words text-foreground">{p.fullName}</p>
              </div>
              <Facts kind={kind} r={p} />
              {people.length > 1 && (
                <Button variant="outline" className="mt-auto min-h-11" disabled={move.isPending} onClick={() => move.mutate({ kind, to: 'rejected', reason: 'Duplicate', target: { ids: people.filter((o) => o.id !== p.id).map((o) => o.id) } })}>
                  Keep this one, reject the {people.length > 2 ? 'others' : 'other'}
                </Button>
              )}
            </div>
          ))}
        </div>
        {people.length > 1 && (
          <Button className="mt-4 min-h-11 self-start" disabled={move.isPending} onClick={() => { const ids = people.map((p) => p.id); if (!same('whatsappNumber')) distinct.mutate({ kind, ids }); move.mutate({ kind, to: 'completed', target: { ids } }); }}>Different people: approve {people.length > 2 ? `all ${people.length}` : 'both'}</Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
