'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Bell, BellOff, Bookmark, Settings, Trash2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { authClient } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ALERT_FREQUENCY_VALUES } from '@/server/db/schema/enums';

const ALERT_FREQUENCY_LABELS: Record<string, string> = { daily: 'Daily', weekly: 'Weekly' };

// Building a /classifieds URL directly from the stored filters JSON —
// symmetric with how ClassifiedsBrowser builds the same query string
// from its own state, so "load" is just navigation, no client-side
// filter-application logic duplicated here. See BLOCKERS.md.
function urlForSavedSearch(queryFilters: unknown): string {
  const filters = (queryFilters ?? {}) as Record<string, unknown>;
  const params = new URLSearchParams();
  for (const key of ['q', 'category', 'area', 'condition', 'priceMin', 'priceMax', 'rating', 'verified']) {
    const value = filters[key];
    if (value != null && value !== '') params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `/classifieds?${qs}` : '/classifieds';
}

type SavedSearch = {
  id: string;
  title: string;
  queryFilters: unknown;
  alert: { isActive: boolean; alertFrequency: string } | null;
};

function ManageDialog({ searches, onClose }: { searches: SavedSearch[]; onClose: () => void }) {
  const utils = trpc.useUtils();
  const deleteSearch = trpc.classifieds.deleteSavedSearch.useMutation({
    onSuccess: () => utils.classifieds.getSavedSearches.invalidate(),
  });
  const toggleAlert = trpc.classifieds.toggleAlert.useMutation({
    onSuccess: () => utils.classifieds.getSavedSearches.invalidate(),
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] w-[92vw] max-w-lg overflow-y-auto rounded-xl bg-card p-6">
        <DialogTitle>Manage saved searches</DialogTitle>
        <div className="mt-4 flex flex-col gap-3">
          {searches.length === 0 && <p className="text-sm text-text-secondary">No saved searches yet.</p>}
          {searches.map((s) => (
            <div key={s.id} className="flex flex-col gap-2 rounded-lg border border-border p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-medium text-foreground">{s.title}</p>
                <Button
                  variant="destructive"
                  size="icon-sm"
                  aria-label="Delete saved search"
                  onClick={() => {
                    if (confirm(`Delete saved search "${s.title}"?`)) deleteSearch.mutate({ id: s.id });
                  }}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
              {s.alert?.isActive && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-text-secondary">Alert frequency</span>
                  <Select
                    value={s.alert.alertFrequency}
                    onValueChange={(v) => v && toggleAlert.mutate({ savedSearchId: s.id, alertFrequency: v as 'daily' | 'weekly' })}
                  >
                    <SelectTrigger aria-label="How often to alert me" className="h-8 w-28">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ALERT_FREQUENCY_VALUES.map((f) => (
                        <SelectItem key={f} value={f}>
                          {ALERT_FREQUENCY_LABELS[f]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function SavedSearchesSidebar() {
  const { data: session } = authClient.useSession();
  const utils = trpc.useUtils();
  const [manageOpen, setManageOpen] = useState(false);
  const { data, isLoading } = trpc.classifieds.getSavedSearches.useQuery(undefined, { enabled: !!session?.user });

  const toggleAlert = trpc.classifieds.toggleAlert.useMutation({
    onSuccess: () => utils.classifieds.getSavedSearches.invalidate(),
  });

  if (!session?.user) return null;

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 font-heading text-base font-semibold text-foreground">
          <Bookmark className="size-4" />
          Saved Searches
        </h2>
        {!!data?.length && (
          <Button variant="ghost" size="icon-sm" aria-label="Manage saved searches" onClick={() => setManageOpen(true)}>
            <Settings className="size-3.5" />
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-9 rounded-lg" />
          ))}
        </div>
      ) : !data || data.length === 0 ? (
        <p className="text-sm text-text-secondary">Save a filtered search to get quick access and alerts here.</p>
      ) : (
        <div className="flex flex-col gap-1.5">
          {data.map((s) => (
            <div key={s.id} className="flex items-center gap-1.5 rounded-lg border border-border px-2 py-1.5">
              <Link href={urlForSavedSearch(s.queryFilters)} className="min-w-0 flex-1 truncate text-sm text-foreground hover:text-gold">
                {s.title}
              </Link>
              <button
                type="button"
                aria-label={s.alert?.isActive ? 'Turn off alerts' : 'Turn on alerts'}
                aria-pressed={!!s.alert?.isActive}
                disabled={toggleAlert.isPending}
                onClick={() => toggleAlert.mutate({ savedSearchId: s.id })}
                className="flex size-6 shrink-0 items-center justify-center rounded-full text-text-secondary hover:bg-muted"
              >
                {s.alert?.isActive ? <Bell className="size-3.5 text-gold" /> : <BellOff className="size-3.5" />}
              </button>
            </div>
          ))}
        </div>
      )}

      {manageOpen && data && <ManageDialog searches={data} onClose={() => setManageOpen(false)} />}
    </div>
  );
}
