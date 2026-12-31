'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Pencil } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { formatMemberNo } from '@/lib/member-number';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { CheckBadges, Facts, LABEL, WhatsAppLink, when, type Kind, type Person, type Status, useReload } from './shared';

const did = (action: string, by: string | null) => (action === 'edited' ? (by ? 'Details corrected' : 'Details changed by member') : action === 'told' ? 'Member was told' : action === 'note' ? 'Note' : action === 'message' ? 'WhatsApp message opened' : action.startsWith('invite-') ? 'Invitation opened on WhatsApp' : action === 'distinct' ? 'Marked as a different person from others with this name' : action === 'pending' ? 'Moved back to Pending' : LABEL[action as Status]);

const EDIT = [['fullName', 'Name', 200], ['whatsappNumber', 'WhatsApp', 20], ['uaeLocation', 'Lives in', 120], ['keralaLocation', 'Kerala', 120], ['profession', 'Job', 150]] as const;

function EditFields({ kind, p, onDone }: { kind: Kind; p: Person; onDone: () => void }) {
  const reload = useReload();
  const fields = EDIT.filter(([key]) => key !== 'profession' || p.profession !== null);
  const [v, setV] = useState<Record<string, string>>(() => Object.fromEntries(fields.map(([key]) => [key, p[key] ?? ''])));
  const save = trpc.registrationsAdmin.edit.useMutation({
    onSuccess: ({ changed }) => { toast.success(changed ? 'Details saved' : 'Nothing was changed'); reload(); onDone(); },
  });
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        // Only what was changed is sent, so an old number in another format does not stop a name correction.
        save.mutate({ kind, id: p.id, changes: Object.fromEntries(fields.filter(([key]) => v[key].trim() !== p[key]).map(([key]) => [key, v[key]])) });
      }}
    >
      {fields.map(([key, label, max]) => (
        <label key={key} className="flex flex-col gap-1 text-sm font-medium text-foreground">{label}<Input value={v[key]} maxLength={max} onChange={(e) => setV({ ...v, [key]: e.target.value })} className="h-11 rounded-lg" /></label>
      ))}
      {save.error && <p role="alert" className="text-sm text-error">{save.error.data?.code === 'CONFLICT' ? 'Another person already uses this WhatsApp number.' : 'Could not save. Check that nothing is empty and the number is like +9715xxxxxxxx.'}</p>}
      <div className="flex gap-2"><Button type="submit" className="min-h-11" disabled={save.isPending}>Save details</Button><Button variant="ghost" type="button" className="min-h-11" onClick={onDone}>Cancel</Button></div>
    </form>
  );
}

/** Everything about one person, with private notes and who did what. */
export function Details({ kind, id, onClose, onMove }: { kind: Kind; id: string; onClose: () => void; onMove: (to: Status) => void }) {
  const utils = trpc.useUtils();
  const q = trpc.registrationsAdmin.details.useQuery({ kind, id });
  const [note, setNote] = useState('');
  const add = trpc.registrationsAdmin.log.useMutation({
    onSuccess: () => { setNote(''); void utils.registrationsAdmin.details.invalidate({ kind, id }); },
    onError: () => toast.error('Could not save the note. Please try again.'),
  });
  const p = q.data?.person;
  const [editing, setEditing] = useState(false);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="top-0 right-0 left-auto flex h-dvh w-full max-w-md translate-x-0 translate-y-0 flex-col gap-5 overflow-y-auto bg-card p-5 shadow-xl" data-testid="details">
        <DialogTitle className="pr-10 break-words">{p?.fullName ?? 'Member details'}</DialogTitle>
        {q.error ? <p role="alert" className="text-error">Could not load. Please close this and try again.</p> : !p || !q.data ? <p className="text-text-secondary">Loading...</p> : (
          <>
            <div className="-mt-3 flex flex-wrap items-center gap-1.5 text-sm">
              {p.memberNo && <span className="font-semibold text-[#1f4fd8]">{formatMemberNo(p.memberNo)}</span>}
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium">{LABEL[p.status]}{p.reason ? `: ${p.reason}` : ''}</span>
              <CheckBadges r={p} />
            </div>
            {editing ? <EditFields kind={kind} p={p} onDone={() => setEditing(false)} /> : <Facts kind={kind} r={p} />}
            {q.data.account && <p className="rounded-xl bg-muted p-3 text-sm break-words text-foreground">Website account: {q.data.account.name}, {q.data.account.email}, since {when.format(new Date(q.data.account.since))}</p>}
            <dl className="rounded-xl border border-border p-3 text-sm text-foreground">
              <div className="flex justify-between gap-3 py-1"><dt>Website account</dt><dd className="font-semibold">{q.data.account ? 'Yes' : 'No'}</dd></div>
              <div className="flex justify-between gap-3 py-1"><dt>Network profile</dt><dd className="text-right font-semibold">{!q.data.network ? 'No' : q.data.network.status === 'approved' ? (q.data.network.visible ? 'Approved, shown' : 'Approved, hidden') : q.data.network.status === 'pending' ? 'Waiting' : 'Rejected'}{q.data.network && `, ${q.data.network.jobTitle}`}</dd></div>
              {q.data.cards.map((c) => <div key={c.company} className="flex justify-between gap-3 py-1"><dt className="min-w-0 break-words">Card: {c.company}</dt><dd className="font-semibold capitalize">{c.status}</dd></div>)}
            </dl>
            <div className="flex flex-wrap gap-2">
              {p.status !== 'completed' && <Button className="min-h-11" onClick={() => onMove('completed')}>Approve</Button>}
              {p.status !== 'rejected' && <Button variant="outline" className="min-h-11" onClick={() => onMove('rejected')}>Reject</Button>}
              {!editing && <Button variant="outline" className="min-h-11" onClick={() => setEditing(true)}><Pencil className="size-4" /> Edit details</Button>}
              <WhatsAppLink kind={kind} r={p} />
            </div>
            <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); if (note.trim()) add.mutate({ kind, id, action: 'note', text: note.trim() }); }}>
              <label htmlFor="admin-note" className="text-sm font-semibold text-foreground">Private note (admins only)</label>
              <textarea id="admin-note" rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} className="rounded-lg border border-border bg-card p-3 text-sm" />
              <Button type="submit" variant="outline" className="min-h-11 self-start" disabled={!note.trim() || add.isPending}>Save note</Button>
            </form>
            <div>
              <h3 className="text-sm font-semibold text-foreground">History</h3>
              <ol className="mt-2 flex flex-col gap-3 border-l-2 border-border pl-4 text-sm">
                {q.data.history.map((h) => (
                  <li key={h.id}>
                    <p className="font-medium break-words text-foreground">{did(h.action, h.by)}{h.text ? `: ${h.text}` : ''}</p>
                    <p className="text-xs text-text-secondary">{when.format(new Date(h.at))}{h.by ? `, ${h.by}` : ''}</p>
                  </li>
                ))}
                <li>
                  <p className="font-medium text-foreground">Registered</p>
                  <p className="text-xs text-text-secondary">{when.format(new Date(p.at))}</p>
                </li>
              </ol>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
