'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { ChevronRight, Search, CheckCircle2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  CATEGORY_TREE_LEVEL1_LICENSE_TIER,
  LICENSE_VERIFICATION_TIER_COPY,
  type LicenseVerificationTier,
} from '@/lib/business-category-license-requirement';

type CategoryNode = { id: string; name: string; slug: string; description: string | null; level: number; children: CategoryNode[] };

export type SelectedCategory = { id: string; name: string; path: string; level1Slug: string };

const TIER_STYLES: Record<LicenseVerificationTier, string> = {
  green: 'bg-success/10 text-success',
  yellow: 'bg-amber-500/10 text-amber-600',
  red: 'bg-error/10 text-error',
};

function countLeaves(node: CategoryNode): number {
  if (node.children.length === 0) return 1;
  return node.children.reduce((sum, child) => sum + countLeaves(child), 0);
}

function nodeMatchesSearch(node: CategoryNode, term: string): boolean {
  if (node.name.toLowerCase().includes(term)) return true;
  return node.children.some((child) => nodeMatchesSearch(child, term));
}

// Advanced Business Registration Form, round 2 — Step 1's "hierarchical,
// collapsible tree... searchable... shows an available-subcategory
// count... auto-collapses once a selection is made." Genuinely new
// component (see CATEGORIES_AVAILABLE header comment on `businesses.
// getCategoryTree`/`business_categories` for why the prior phase's flat
// searchable list wasn't reused). Root (Level 1) groups always render;
// a group auto-expands while its own subtree matches the current search
// term, and collapses back to just the selected path once a leaf is
// picked and the search box is cleared.
export function CategoryTreeSelect({ value, onSelect }: { value: SelectedCategory | null; onSelect: (category: SelectedCategory) => void }) {
  const { data: tree, isLoading } = trpc.businesses.getCategoryTree.useQuery();
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const term = search.trim().toLowerCase();
  const roots = useMemo(() => tree ?? [], [tree]);

  const totalLeaves = useMemo(() => roots.reduce((sum, r) => sum + countLeaves(r), 0), [roots]);
  const matchingLeafCount = useMemo(() => {
    if (!term) return totalLeaves;
    const countMatching = (node: CategoryNode): number => {
      if (node.children.length === 0) return node.name.toLowerCase().includes(term) ? 1 : 0;
      return node.children.reduce((sum, child) => sum + countMatching(child), 0);
    };
    return roots.reduce((sum, r) => sum + countMatching(r), 0);
  }, [roots, term, totalLeaves]);

  const toggle = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelect = (node: CategoryNode, ancestors: CategoryNode[]) => {
    const path = [...ancestors, node].map((n) => n.name).join(' > ');
    onSelect({ id: node.id, name: node.name, path, level1Slug: ancestors[0]?.slug ?? node.slug });
    // Auto-collapse everything except the newly-selected path.
    setExpanded(new Set(ancestors.map((a) => a.id)));
    setSearch('');
  };

  const renderNode = (node: CategoryNode, ancestors: CategoryNode[]): ReactNode => {
    if (term && !nodeMatchesSearch(node, term)) return null;
    const isLeaf = node.children.length === 0;
    const isExpanded = expanded.has(node.id) || (!!term && node.children.length > 0);
    const isSelected = value?.id === node.id;
    const depth = ancestors.length;
    const tier = depth === 0 ? CATEGORY_TREE_LEVEL1_LICENSE_TIER[node.slug] : undefined;

    return (
      <li key={node.id}>
        <div
          className="flex min-h-11 items-center gap-1.5 rounded-md px-2 py-1.5"
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
        >
          {!isLeaf && (
            <button
              type="button"
              aria-label={isExpanded ? `Collapse ${node.name}` : `Expand ${node.name}`}
              onClick={() => toggle(node.id)}
              className="flex size-6 shrink-0 items-center justify-center text-text-secondary"
            >
              <ChevronRight className={`size-4 transition-transform duration-200 ease-out ${isExpanded ? 'rotate-90' : ''}`} />
            </button>
          )}
          <button
            type="button"
            onClick={() => (isLeaf ? handleSelect(node, ancestors) : toggle(node.id))}
            className={`flex flex-1 items-center justify-between gap-2 rounded-md px-2 py-1 text-left text-sm ${isLeaf ? '' : 'font-medium'}`}
            style={isSelected ? { backgroundColor: 'color-mix(in srgb, var(--gold) 12%, transparent)', color: 'var(--gold-text)' } : undefined}
          >
            <span className="flex items-center gap-1.5">
              {isSelected && <CheckCircle2 className="size-3.5 shrink-0" />}
              {node.name}
            </span>
            {tier && (
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${TIER_STYLES[tier]}`}>
                {LICENSE_VERIFICATION_TIER_COPY[tier].label}
              </span>
            )}
          </button>
        </div>
        {!isLeaf && isExpanded && (
          <ul>{node.children.map((child) => renderNode(child, [...ancestors, node]))}</ul>
        )}
      </li>
    );
  };

  if (isLoading) return <Skeleton className="h-48 rounded-lg" />;

  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-text-secondary" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search categories (e.g. pizza, salon, clinic)"
          className="pl-8"
          aria-controls="categoryTreeList"
        />
      </div>
      <p className="text-xs text-text-secondary">
        {term ? `${matchingLeafCount} matching ${matchingLeafCount === 1 ? 'category' : 'categories'}` : `${totalLeaves} categories available`}
      </p>
      {value && (
        <p className="flex items-center gap-1.5 rounded-md bg-success/10 px-2.5 py-1.5 text-xs font-medium text-success">
          <CheckCircle2 className="size-3.5 shrink-0" />
          {value.path}
        </p>
      )}
      <ul id="categoryTreeList" className="flex max-h-72 flex-col gap-0.5 overflow-y-auto rounded-lg border border-border p-1.5">
        {roots.map((root) => renderNode(root, [])).filter(Boolean)}
        {term && matchingLeafCount === 0 && <li className="px-2 py-3 text-center text-sm text-text-secondary">No categories match &ldquo;{search}&rdquo;.</li>}
      </ul>
    </div>
  );
}
