'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Scale, X } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

type BusinessOption = { id: string; name: string };

// Business Directory Phase 13.1 task 2 -- "'Compare' button/affordance
// that lets the visitor pick 1-2 *other* businesses to compare against
// the current one." A simple picker, per the brief's own "doesn't need
// to be fancy" -- reuses `businesses.list`'s own existing search/filter
// query (same debounced-search-then-list pattern as
// `PlacesAutocompleteInput`, this app's own established "search box +
// dropdown of results" precedent) rather than a new dedicated search
// endpoint. Capped at 2 extra picks (plus the current business) so the
// resulting 2-3 id URL always satisfies `comparison.compareBusinesses`'s
// own `min(2).max(3)` input.
export function BusinessComparisonPicker({ currentBusinessId, currentBusinessName }: { currentBusinessId: string; currentBusinessName: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<BusinessOption[]>([]);

  useEffect(() => {
    const id = setTimeout(() => setSearch(searchInput), 300);
    return () => clearTimeout(id);
  }, [searchInput]);

  const { data, isLoading } = trpc.businesses.list.useQuery(
    { page: 1, search: search.trim() || undefined },
    { enabled: open && search.trim().length >= 2 }
  );

  const results = (data?.items ?? []).filter(
    (b) => b.id !== currentBusinessId && !selected.some((s) => s.id === b.id)
  );

  const toggle = (option: BusinessOption) => {
    setSelected((prev) => {
      if (prev.some((s) => s.id === option.id)) return prev.filter((s) => s.id !== option.id);
      return prev.length >= 2 ? prev : [...prev, option];
    });
  };

  const startCompare = () => {
    const ids = [currentBusinessId, ...selected.map((s) => s.id)];
    router.push(`/business-directory/compare?businesses=${ids.join(',')}`);
    setOpen(false);
  };

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)} className="gap-1.5">
        <Scale className="size-4" />
        Compare
      </Button>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) {
            setSelected([]);
            setSearchInput('');
          }
        }}
      >
        <DialogContent className="max-h-[85vh] w-[94vw] max-w-md overflow-y-auto rounded-xl bg-card p-6">
          <DialogTitle>Compare {currentBusinessName}</DialogTitle>
          <p className="mt-1 text-sm text-text-secondary">Pick 1-2 other businesses to compare side-by-side.</p>

          <Input
            className="mt-4"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search businesses..."
            autoComplete="off"
          />

          {selected.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {selected.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => toggle(s)}
                  className="inline-flex items-center gap-1 rounded-full bg-gold/15 px-2.5 py-1 text-xs font-medium text-gold-text"
                >
                  {s.name}
                  <X className="size-3" />
                </button>
              ))}
            </div>
          )}

          {isLoading && search.trim().length >= 2 && <p className="mt-3 text-sm text-text-secondary">Searching...</p>}

          {results.length > 0 && (
            <ul className="mt-3 flex flex-col gap-0.5 rounded-lg border border-border">
              {results.slice(0, 8).map((b) => (
                <li key={b.id}>
                  <label className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm hover:bg-muted">
                    <Checkbox
                      checked={selected.some((s) => s.id === b.id)}
                      onCheckedChange={() => toggle({ id: b.id, name: b.name })}
                      disabled={selected.length >= 2}
                    />
                    {b.name}
                  </label>
                </li>
              ))}
            </ul>
          )}

          {search.trim().length >= 2 && !isLoading && results.length === 0 && (
            <p className="mt-3 text-sm text-text-secondary">No other businesses match.</p>
          )}

          <Button
            className="mt-5 w-full bg-gold text-gold-foreground hover:bg-gold/85"
            disabled={selected.length === 0}
            onClick={startCompare}
          >
            Compare Selected ({1 + selected.length})
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
