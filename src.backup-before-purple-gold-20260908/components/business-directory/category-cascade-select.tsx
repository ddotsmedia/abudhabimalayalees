'use client';

import { useMemo, useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import type { CategoryNode } from '@/server/trpc/routers/categories';

// Business Directory Phase 10.2 — task 3's "product add form shows
// cascading category selector (Level 1 dropdown -> Level 2 -> Level
// 3)." Driven by a single `categories.getHierarchy` fetch (the whole
// 170-row taxonomy is a trivial payload, same reasoning as that
// procedure's own comment) rather than three separate
// `getCategoriesByLevel` calls re-fetched on every cascade step —
// Level 2/3 options are just a client-side filter of the one tree
// already in memory (`.children` of whichever parent is selected).
//
// `value`/`onChange` carry only the resolved *leaf* (Level 3)
// category id — the only thing `addProduct`/`updateProduct` accept —
// same "controlled value is the thing the mutation actually needs, not
// the whole selection path" shape as every other controlled input in
// `ProductForm`.
//
// Level 1/2 selection is *derived*, not mirrored into state via a
// `useEffect`, to recover the correct cascade for an already-assigned
// leaf (the edit-product case) without a `set-state-in-effect` lint
// violation — same "override ?? derived-from-data" fix
// `business-directory-browser.tsx`'s own `city`/`cityOverride` already
// uses for the identical class of problem (see BLOCKERS.md #156).
// `l1Override`/`l2Override`: `undefined` = no explicit user choice yet
// (fall back to walking the tree for `value`'s own ancestors); `null`
// = the user explicitly cleared it.
function findPath(tree: CategoryNode[], leafId: string): [CategoryNode, CategoryNode, CategoryNode] | null {
  for (const l1 of tree) {
    for (const l2 of l1.children) {
      for (const l3 of l2.children) {
        if (l3.id === leafId) return [l1, l2, l3];
      }
    }
  }
  return null;
}

export function CategoryCascadeSelect({ value, onChange }: { value: string | undefined; onChange: (leafId: string | undefined) => void }) {
  const { data: tree, isLoading } = trpc.categories.getHierarchy.useQuery();
  const [l1Override, setL1Override] = useState<string | null | undefined>(undefined);
  const [l2Override, setL2Override] = useState<string | null | undefined>(undefined);

  const pathForValue = tree && value ? findPath(tree, value) : null;
  const l1Id = l1Override !== undefined ? (l1Override ?? undefined) : pathForValue?.[0].id;
  const l2Id = l2Override !== undefined ? (l2Override ?? undefined) : pathForValue?.[1].id;

  const l1Options = useMemo(() => tree ?? [], [tree]);
  const l2Options = useMemo(() => l1Options.find((n) => n.id === l1Id)?.children ?? [], [l1Options, l1Id]);
  const l3Options = useMemo(() => l2Options.find((n) => n.id === l2Id)?.children ?? [], [l2Options, l2Id]);

  if (isLoading) return <Skeleton className="h-10 rounded-lg" />;

  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="cat-l1">Category</Label>
        <Select
          value={l1Id ?? 'none'}
          onValueChange={(v) => {
            setL1Override(!v || v === 'none' ? null : v);
            setL2Override(null);
            onChange(undefined);
          }}
        >
          <SelectTrigger id="cat-l1" className="w-full">
            <SelectValue placeholder="Select category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Select category</SelectItem>
            {l1Options.map((n) => (
              <SelectItem key={n.id} value={n.id}>
                {n.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="cat-l2">Subcategory</Label>
        <Select
          value={l2Id ?? 'none'}
          onValueChange={(v) => {
            setL2Override(!v || v === 'none' ? null : v);
            onChange(undefined);
          }}
          disabled={!l1Id}
        >
          <SelectTrigger id="cat-l2" className="w-full">
            <SelectValue placeholder="Select subcategory" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Select subcategory</SelectItem>
            {l2Options.map((n) => (
              <SelectItem key={n.id} value={n.id}>
                {n.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="cat-l3">Product type</Label>
        <Select value={value ?? 'none'} onValueChange={(v) => onChange(!v || v === 'none' ? undefined : v)} disabled={!l2Id}>
          <SelectTrigger id="cat-l3" className="w-full">
            <SelectValue placeholder="Select product type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Select product type</SelectItem>
            {l3Options.map((n) => (
              <SelectItem key={n.id} value={n.id}>
                {n.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
