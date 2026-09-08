'use client';

import { useState } from 'react';
import { Plus, Send, Trash2, Eye, X } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

function formatDate(d: Date | string | null) {
  return d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
}

const STATUS_LABEL: Record<string, string> = { draft: 'Draft', sending: 'Sending…', sent: 'Sent' };

function CampaignEditor({ campaignId, onClose }: { campaignId: string | 'new'; onClose: () => void }) {
  const utils = trpc.useUtils();
  const isNew = campaignId === 'new';
  const { data: existing } = trpc.adminNewsletter.getCampaign.useQuery({ id: campaignId }, { enabled: !isNew });

  const [name, setName] = useState(existing?.name ?? '');
  const [subject, setSubject] = useState(existing?.subject ?? '');
  const [bodyHtml, setBodyHtml] = useState(existing?.bodyHtml ?? '');
  const [hydrated, setHydrated] = useState(isNew);

  if (!hydrated && existing) {
    setName(existing.name);
    setSubject(existing.subject);
    setBodyHtml(existing.bodyHtml);
    setHydrated(true);
  }

  const create = trpc.adminNewsletter.createCampaign.useMutation({
    onSuccess: () => {
      utils.adminNewsletter.listCampaigns.invalidate();
      onClose();
    },
  });
  const update = trpc.adminNewsletter.updateCampaign.useMutation({
    onSuccess: () => {
      utils.adminNewsletter.listCampaigns.invalidate();
      onClose();
    },
  });

  const saving = create.isPending || update.isPending;
  const error = create.error?.message ?? update.error?.message;

  const onSave = () => {
    if (!name.trim() || !subject.trim() || !bodyHtml.trim()) return;
    if (isNew) create.mutate({ name, subject, bodyHtml });
    else update.mutate({ id: campaignId, name, subject, bodyHtml });
  };

  return (
    <DialogContent className="max-h-[90vh] w-[92vw] max-w-2xl overflow-y-auto rounded-xl bg-card p-6">
      <DialogTitle>{isNew ? 'New campaign' : 'Edit campaign'}</DialogTitle>
      <div className="mt-4 flex flex-col gap-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-text-secondary">Internal name</label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. August Newsletter" className="h-10" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-text-secondary">Subject line</label>
          <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject recipients will see" className="h-10" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-text-secondary">Body (HTML)</label>
          <Textarea value={bodyHtml} onChange={(e) => setBodyHtml(e.target.value)} rows={10} placeholder="<p>Hello!</p>" className="font-mono text-xs" />
        </div>
        {error && <p className="text-sm text-error">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={onSave} disabled={saving}>
            Save draft
          </Button>
        </div>
      </div>
    </DialogContent>
  );
}

// Admin Panel Upgrade — real newsletter/broadcast campaigns. Sends
// immediately (no scheduling — see admin-email-campaigns.tsx's own
// comment on why send-later is out of scope), open tracking is a
// best-effort aggregate (see admin-newsletter.ts).
export function AdminNewsletterCampaigns() {
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const [previewing, setPreviewing] = useState<{ subject: string; bodyHtml: string } | null>(null);

  const utils = trpc.useUtils();
  const { data: campaigns, isLoading } = trpc.adminNewsletter.listCampaigns.useQuery();
  const deleteCampaign = trpc.adminNewsletter.deleteCampaign.useMutation({ onSuccess: () => utils.adminNewsletter.listCampaigns.invalidate() });
  const sendCampaign = trpc.adminNewsletter.sendCampaign.useMutation({ onSuccess: () => utils.adminNewsletter.listCampaigns.invalidate() });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <Button onClick={() => setEditing('new')}>
          <Plus className="size-3.5" />
          New campaign
        </Button>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-lg" />
          ))}
        </div>
      ) : !campaigns || campaigns.length === 0 ? (
        <p className="py-10 text-center text-sm text-text-secondary">No campaigns yet — create one above.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {campaigns.map((c) => (
            <div key={c.id} className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">{c.name}</p>
                <p className="truncate text-sm text-text-secondary">{c.subject}</p>
                <p className="mt-1 text-xs text-text-secondary">
                  {STATUS_LABEL[c.status]}
                  {c.status === 'sent' && ` · ${c.recipientCount} sent · ${c.openCount} opens · ${formatDate(c.sentAt)}`}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button variant="outline" size="sm" onClick={() => setPreviewing({ subject: c.subject, bodyHtml: c.bodyHtml })}>
                  <Eye className="size-3.5" />
                </Button>
                {c.status === 'draft' && (
                  <>
                    <Button variant="outline" size="sm" onClick={() => setEditing(c.id)}>
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (confirm(`Send "${c.name}" to every active subscriber now? This can't be undone.`)) sendCampaign.mutate({ id: c.id });
                      }}
                      disabled={sendCampaign.isPending}
                    >
                      <Send className="size-3.5" />
                      Send
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => deleteCampaign.mutate({ id: c.id })}>
                      <Trash2 className="size-3.5 text-error" />
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        {editing !== null && <CampaignEditor campaignId={editing} onClose={() => setEditing(null)} />}
      </Dialog>

      <Dialog open={previewing !== null} onOpenChange={(open) => !open && setPreviewing(null)}>
        {previewing && (
          <DialogContent className="max-h-[85vh] w-[92vw] max-w-2xl overflow-y-auto rounded-xl bg-card p-6">
            <div className="flex items-center justify-between">
              <DialogTitle>{previewing.subject}</DialogTitle>
              <button onClick={() => setPreviewing(null)} aria-label="Close">
                <X className="size-4 text-text-secondary" />
              </button>
            </div>
            <div className="mt-4 rounded-lg border border-border p-4" dangerouslySetInnerHTML={{ __html: previewing.bodyHtml }} />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
