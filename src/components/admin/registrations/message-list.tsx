'use client';

import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { PANEL, PhoneNumber, WhatsAppLink, useReload, whatsappText, type Kind } from './shared';
import { useQueue } from './use-queue';

/** Approved people, or rejected people with a note, who have not been told yet, one after another. The admin presses send in WhatsApp each time. */
export function MessageList({ kind, status, total, onClose }: { kind: Kind; status: 'completed' | 'rejected'; total: number; onClose: () => void }) {
  const utils = trpc.useUtils();
  const reload = useReload();
  const { person, at, state, next, back, retry } = useQueue(async (afterId) => (await utils.registrationsAdmin.toMessage.fetch({ kind, status, afterId }, { staleTime: 0 })).items);
  const log = trpc.registrationsAdmin.log.useMutation();
  const close = () => { reload(); onClose(); };
  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent className={`${PANEL} sm:max-w-lg`} data-testid="message-list">
        <DialogTitle>{status === 'completed' ? 'Message approved people' : 'Tell rejected people'}</DialogTitle>
        <p className="mt-1 text-sm text-text-secondary">You press send in WhatsApp each time. Go slowly: WhatsApp can block a number that sends many messages quickly.</p>
        {person ? (
          <>
            <p className="mt-4 text-sm text-text-secondary">{at + 1} of {Math.max(total, at + 1)}</p>
            <p data-testid="message-name" className="text-xl font-bold break-words text-foreground">{person.fullName}</p>
            <p><PhoneNumber value={person.whatsappNumber} /></p>
            <p lang="ml" className="mt-3 rounded-xl bg-[#e3f5ea] p-4 text-sm leading-relaxed text-foreground">{whatsappText(kind, person)}</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="col-span-2 grid"><WhatsAppLink kind={kind} r={person} big onOpened={next} /></div>
              <Button variant="outline" className="min-h-11" onClick={next}>Skip for now</Button>
              <Button variant="outline" className="min-h-11" disabled={log.isPending} onClick={() => log.mutate({ kind, id: person.id, action: 'message' }, { onSuccess: next })}>Already told</Button>
              {at > 0 && <Button variant="ghost" className="min-h-11" onClick={back}>Back</Button>}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-4 py-12 text-center">
            <p className="text-text-secondary">{state === 'error' ? 'Could not load. Please try again.' : state === 'end' ? 'Nobody else to message.' : 'Loading...'}</p>
            {state === 'error' && <Button className="min-h-11" onClick={retry}>Try again</Button>}
            {state === 'end' && <Button className="min-h-11" onClick={close}>Finish</Button>}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
