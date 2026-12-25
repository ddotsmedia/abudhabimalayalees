'use client';

import { showDate } from '@/lib/show-date';
import { useState } from 'react';
import { Sparkles, Trash2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FEATURED_TYPE_VALUES, type FeaturedType } from '@/server/db/schema/enums';
import type { CategoryNode } from '@/server/trpc/routers/categories';

const FEATURED_TYPE_LABELS: Record<FeaturedType, string> = {
  directory_homepage: 'Directory Homepage',
  category_page: 'Category Page',
  search_results: 'Search Results',
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function inThirtyDaysIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return d.toISOString().slice(0, 10);
}

// Flattens the category tree into a single indented list -- the same
// "pick from the full 170-row taxonomy" need `CategoryCascadeSelect`
// solves with a 3-step cascade, but this form only needs a single
// select (an admin picking one specific category to feature a business
// in, not building a product's own category assignment path).
function flattenCategories(nodes: CategoryNode[], depth = 0): { id: string; label: string }[] {
  return nodes.flatMap((n) => [{ id: n.id, label: `${'— '.repeat(depth)}${n.name}` }, ...flattenCategories(n.children, depth + 1)]);
}

// Business Directory Phase 12.1 task 2 -- "/admin/featured-businesses
// shows management interface (select business + feature type +
// duration)." A simple type-to-search business picker (no generic
// Combobox exists anywhere in this app) backed by the existing
// `businesses.adminList` search, same query this router's own
// `AdminBusinessesManager` already uses.
export function AdminFeaturedBusinessesManager() {
  const utils = trpc.useUtils();
  const [businessSearch, setBusinessSearch] = useState('');
  const [selectedBusiness, setSelectedBusiness] = useState<{ id: string; name: string } | null>(null);
  const [featuredType, setFeaturedType] = useState<FeaturedType>('directory_homepage');
  const [categoryId, setCategoryId] = useState<string | undefined>(undefined);
  const [startDate, setStartDate] = useState(todayIso());
  const [endDate, setEndDate] = useState(inThirtyDaysIso());

  const businessResults = trpc.businesses.adminList.useQuery({ search: businessSearch }, { enabled: businessSearch.trim().length >= 2 });
  const categoryTree = trpc.categories.getHierarchy.useQuery(undefined, { enabled: featuredType === 'category_page' });
  const categoryOptions = categoryTree.data ? flattenCategories(categoryTree.data) : [];

  const list = trpc.admin.adminListFeaturedBusinesses.useQuery();
  const invalidate = () => utils.admin.adminListFeaturedBusinesses.invalidate();

  const create = trpc.admin.adminCreateFeaturedBusiness.useMutation({
    onSuccess: () => {
      invalidate();
      setSelectedBusiness(null);
      setBusinessSearch('');
      setCategoryId(undefined);
    },
  });
  const toggle = trpc.admin.adminToggleFeaturedBusiness.useMutation({ onSuccess: invalidate });
  const remove = trpc.admin.adminDeleteFeaturedBusiness.useMutation({ onSuccess: invalidate });

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBusiness) return;
    create.mutate({
      businessId: selectedBusiness.id,
      featuredType,
      categoryId: featuredType === 'category_page' ? categoryId : undefined,
      startDate,
      endDate,
    });
  }

  return (
    <div className="flex flex-col gap-6 p-6 sm:p-8">
      <div>
        <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Featured Businesses</h1>
        <p className="mt-1 text-text-secondary">Promote businesses on the directory homepage, category pages, and search results.</p>
      </div>

      <form onSubmit={onSubmit} className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6 shadow-sm">
        <h2 className="font-heading text-lg font-semibold text-foreground">Add a featured slot</h2>

        <Label className="flex flex-col items-start gap-1">
          Business
          {selectedBusiness ? (
            <div className="flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm">
              {selectedBusiness.name}
              <button type="button" className="text-xs text-gold hover:underline" onClick={() => setSelectedBusiness(null)}>
                Change
              </button>
            </div>
          ) : (
            <div className="relative w-full">
              <Input value={businessSearch} onChange={(e) => setBusinessSearch(e.target.value)} placeholder="Type a business name to search..." />
              {businessSearch.trim().length >= 2 && (businessResults.data?.items.length ?? 0) > 0 && (
                <div className="absolute z-10 mt-1 w-full rounded-lg border border-border bg-card shadow-md">
                  {businessResults.data!.items.slice(0, 8).map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      className="block w-full px-3 py-2 text-left text-sm hover:bg-muted"
                      onClick={() => {
                        setSelectedBusiness({ id: b.id, name: b.name });
                        setBusinessSearch('');
                      }}
                    >
                      {b.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </Label>

        <Label className="flex flex-col items-start gap-1">
          Feature type
          <Select value={featuredType} onValueChange={(v) => v && setFeaturedType(v as FeaturedType)}>
            <SelectTrigger aria-label="Feature type" className="h-9 w-full rounded-lg bg-background text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FEATURED_TYPE_VALUES.map((t) => (
                <SelectItem key={t} value={t}>
                  {FEATURED_TYPE_LABELS[t]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Label>

        {featuredType === 'category_page' && (
          <Label className="flex flex-col items-start gap-1">
            Category
            <Select value={categoryId ?? ''} onValueChange={(v) => setCategoryId(v || undefined)}>
              <SelectTrigger aria-label="Select category" className="h-9 w-full rounded-lg bg-background text-sm">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {categoryOptions.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Label>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Label className="flex flex-col items-start gap-1">
            Start date
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
          </Label>
          <Label className="flex flex-col items-start gap-1">
            End date
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
          </Label>
        </div>

        {create.error && <p className="text-sm text-error">{create.error.message}</p>}

        <Button
          type="submit"
          disabled={!selectedBusiness || (featuredType === 'category_page' && !categoryId) || create.isPending}
          className="self-start bg-gold text-gold-foreground hover:bg-gold/85"
        >
          {create.isPending ? 'Adding...' : 'Add featured slot'}
        </Button>
      </form>

      <div className="flex flex-col gap-3">
        <h2 className="font-heading text-lg font-semibold text-foreground">Current featured slots</h2>
        {list.isLoading ? (
          <Skeleton className="h-32 rounded-lg" />
        ) : !list.data || list.data.length === 0 ? (
          <p className="text-sm text-text-secondary">No featured slots yet.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {list.data.map((f) => (
              <div key={f.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-3">
                <div className="flex flex-col gap-0.5">
                  <p className="flex items-center gap-1.5 font-medium text-foreground">
                    <Sparkles className="size-3.5 text-gold" />
                    {f.businessName}
                  </p>
                  <p className="text-xs text-text-secondary">
                    {FEATURED_TYPE_LABELS[f.featuredType]}
                    {f.categoryName ? ` — ${f.categoryName}` : ''} &middot; {showDate(new Date(f.startDate))} to{' '}
                    {showDate(new Date(f.endDate))}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={toggle.isPending}
                    onClick={() => toggle.mutate({ id: f.id, isActive: !f.isActive })}
                  >
                    {f.isActive ? 'Active' : 'Paused'}
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon-sm"
                    aria-label="Remove featured slot"
                    disabled={remove.isPending}
                    onClick={() => {
                      if (confirm(`Remove ${f.businessName}'s featured slot?`)) remove.mutate({ id: f.id });
                    }}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
