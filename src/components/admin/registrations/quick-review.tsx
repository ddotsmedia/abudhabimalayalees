'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ArrowLeft, Check, SkipForward, X } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { formatMemberNo } from '@/lib/member-number';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { CheckBadges, Facts, PANEL, REASONS, RejectReasons, useReload, type Kind } from './shared';
import { useQueue } from './use-queue';

type Filters = { search?: string; days?: 1 | 7 | 30; check?: 'ok' | 'look' | 'repeated' };

/** One waiting person at a time: approve, reject or skip, with big buttons or the A, R and S keys. */
export function QuickReview({ kind, filters, total, onClose }: { kind: Kind; filters: Filters; total: number; onClose: () => void }) {
  const utils = trpc.useUtils();
  const reload = useReload();
  const { person, at, state, next, back, retry } = useQueue((afterId) => utils.registrationsAdmin.queue.fetch({ kind, afterId, ...filters }, { staleTime: 0 }));
  const [done, setDone] = useState<Record<string, 'completed' | 'rejected'>>({});
  const [rejecting, setRejecting] = useState(false);
  const move = trpc.registrationsAdmin.move.useMutation({ onError: () => toast.error('Could not save. Please try again.') });
  const close = () => { reload(); onClose(); };

  const decide = (to: 'completed' | 'rejected', reason?: string) => {
    if (!person || move.isPending) return;
    move.mutate({ kind, to, reason, target: { ids: [person.id] } }, {
      onSuccess: () => {
        setDone((d) => ({ ...d, [person.id]: to }));
        setRejecting(false);
        next();
      },
    });
  };
  const go = (step: () => void) => { if (!move.isPending) { setRejecting(false); step(); } };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || (e.target as HTMLElement).tagName === 'INPUT') return;
      const key = e.key.toLowerCase();
      if (key === 'arrowleft') return go(back);
      if (!person) return;
      if (rejecting && /^[1-5]$/.test(key)) return decide('rejected', REASONS[Number(key) - 1]);
      if (key === 'a') decide('completed');
      if (key === 'r') setRejecting(true);
      if (key === 's') go(next);
    };
    // Capture: the dialog keeps the arrow keys to itself.
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });

  const approved = Object.values(done).filter((s) => s === 'completed').length;
  const rejected = Object.values(done).length - approved;
  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent className={`${PANEL} sm:max-w-xl`} data-testid="quick-review">
        <DialogTitle>Quick review</DialogTitle>
        <p className="mt-1 text-sm text-text-secondary" aria-live="polite">{person ? `${at + 1} of ${Math.max(total, at + 1)} · ` : ''}{approved} approved, {rejected} rejected</p>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-[#1f4fd8] transition-[width]" style={{ width: `${Math.min(100, (at / Math.max(1, total)) * 100)}%` }} /></div>

        {person ? (
          <>
            <div className="mt-4 rounded-2xl border border-border p-4 sm:p-5">
              {person.memberNo && <p className="text-sm font-semibold text-[#1f4fd8]">{formatMemberNo(person.memberNo)}</p>}
              <p data-testid="review-name" className="text-2xl font-bold break-words text-foreground">{person.fullName}</p>
              <div className="mt-2 flex flex-wrap gap-1.5"><CheckBadges r={person} /></div>
              {done[person.id] && <p className="mt-2 text-sm font-semibold text-foreground">You {done[person.id] === 'completed' ? 'approved' : 'rejected'} this person. Choose again to change it.</p>}
              <div className="mt-4"><Facts kind={kind} r={person} /></div>
            </div>
            <div className="mt-4">
              {rejecting ? (
                <RejectReasons numbered busy={move.isPending} onPick={(reason) => decide('rejected', reason)} onCancel={() => setRejecting(false)} />
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Button className="min-h-14 bg-[#0b6b3a] text-base text-white hover:bg-[#095730]" disabled={move.isPending} onClick={() => decide('completed')}><Check className="size-5" /> Approve</Button>
                  <Button variant="destructive" className="min-h-14 text-base" disabled={move.isPending} onClick={() => setRejecting(true)}><X className="size-5" /> Reject</Button>
                  <Button variant="outline" className="min-h-11" disabled={at === 0 || move.isPending} onClick={() => go(back)}><ArrowLeft className="size-4" /> Back</Button>
                  <Button variant="outline" className="min-h-11" disabled={move.isPending} onClick={() => go(next)}><SkipForward className="size-4" /> Skip</Button>
                </div>
              )}
              <p className="mt-3 hidden text-center text-xs text-text-secondary sm:block">Keys: A approve, R reject, S skip, ← back</p>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-4 py-12 text-center">
            <p className="text-text-secondary">{state === 'error' ? 'Could not load. Please try again.' : state === 'end' ? 'You have reached the end of the list.' : 'Loading...'}</p>
            {state === 'error' && <Button className="min-h-11" onClick={retry}>Try again</Button>}
            {state === 'end' && <div className="flex gap-2">{at > 0 && <Button variant="outline" className="min-h-11" onClick={back}>Back</Button>}<Button className="min-h-11" onClick={close}>Finish</Button></div>}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
