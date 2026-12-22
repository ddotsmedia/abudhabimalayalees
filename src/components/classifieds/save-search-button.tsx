'use client';

import { useState, type FormEvent } from 'react';
import { BookmarkPlus } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { authClient } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { CLASSIFIED_CATEGORY_VALUES, CLASSIFIED_CONDITION_VALUES, UAE_AREA_VALUES } from '@/server/db/schema/enums';

// The filters object mirrors the URL query params ClassifiedsBrowser
// already builds — passed in as-is from there rather than re-derived
// here, so there's exactly one place that knows the param names.
export type SavedSearchFilters = {
  q?: string;
  category?: string;
  area?: string;
  condition?: string;
  priceMin?: string;
  priceMax?: string;
  rating?: '4plus';
  verified?: '1';
};

export function SaveSearchButton({ filters }: { filters: SavedSearchFilters }) {
  const { data: session } = authClient.useSession();
  const utils = trpc.useUtils();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const saveSearch = trpc.classifieds.saveSearch.useMutation({
    onSuccess: () => {
      utils.classifieds.getSavedSearches.invalidate();
      setOpen(false);
      setTitle('');
    },
  });

  if (!session?.user) return null;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    saveSearch.mutate({
      title: title.trim(),
      filters: {
        q: filters.q,
        category: filters.category as (typeof CLASSIFIED_CATEGORY_VALUES)[number] | undefined,
        area: filters.area as (typeof UAE_AREA_VALUES)[number] | undefined,
        condition: filters.condition as (typeof CLASSIFIED_CONDITION_VALUES)[number] | undefined,
        priceMin: filters.priceMin ? Number(filters.priceMin) : undefined,
        priceMax: filters.priceMax ? Number(filters.priceMax) : undefined,
        rating: filters.rating,
        verified: filters.verified,
      },
    });
  };

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)} className="mb-3">
        <BookmarkPlus className="size-3.5" />
        Save this search
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="w-[92vw] max-w-sm rounded-xl bg-card p-6">
          <DialogTitle>Save this search</DialogTitle>
          <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="search-title">Name</Label>
              <Input
                id="search-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Used laptops under AED 500"
                autoFocus
                required
              />
            </div>
            {saveSearch.error && <p className="text-sm text-error">{saveSearch.error.message}</p>}
            <Button type="submit" disabled={saveSearch.isPending} className="bg-gold text-gold-foreground hover:bg-gold/85">
              {saveSearch.isPending ? 'Saving...' : 'Save search'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
