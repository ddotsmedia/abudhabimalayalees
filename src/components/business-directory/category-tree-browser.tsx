'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronRight, FolderTree } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Skeleton } from '@/components/ui/skeleton';
import type { CategoryNode } from '@/server/trpc/routers/categories';

// Business Directory Phase 10.2 task 3 — "/business-directory category
// browser shows tree (expandable)." A separate surface from task 4's
// own `/categories/[slug]` page (that page shows one category's own
// products; this component is the directory-wide navigation entry
// point into that page) — the brief names both as distinct
// requirements, so both were built (see PROMPTS.md's own note on this
// phase). Plain expand/collapse state (two `Set<string>` of expanded
// Level 1/Level 2 ids) over the same single `getHierarchy` fetch
// `CategoryCascadeSelect` already uses — no separate query needed.
// Every node (Level 1, 2, and 3 alike) links to `/categories/[slug]`,
// not just leaves — that page's own descendant-aggregation already
// handles "show every product under this branch" at any level, so a
// Level 1 link is just as meaningful as a Level 3 one.
function CategoryRow({ node, depth, expanded, onToggle }: { node: CategoryNode; depth: number; expanded: Set<string>; onToggle: (id: string) => void }) {
  const hasChildren = node.children.length > 0;
  const isOpen = expanded.has(node.id);

  return (
    <li>
      <div className="flex items-center gap-1" style={{ paddingLeft: depth * 16 }}>
        {hasChildren ? (
          <button
            type="button"
            onClick={() => onToggle(node.id)}
            aria-label={isOpen ? `Collapse ${node.name}` : `Expand ${node.name}`}
            className="flex size-6 shrink-0 items-center justify-center rounded text-text-secondary hover:bg-muted"
          >
            {isOpen ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
          </button>
        ) : (
          <span className="size-6 shrink-0" />
        )}
        <Link
          href={`/categories/${node.slug}`}
          className={`truncate py-1.5 text-sm hover:text-gold hover:underline ${depth === 0 ? 'font-semibold text-foreground' : 'text-text-secondary'}`}
        >
          {node.name}
        </Link>
      </div>
      {hasChildren && isOpen && (
        <ul>
          {node.children.map((child) => (
            <CategoryRow key={child.id} node={child} depth={depth + 1} expanded={expanded} onToggle={onToggle} />
          ))}
        </ul>
      )}
    </li>
  );
}

export function CategoryTreeBrowser() {
  const { data: tree, isLoading } = trpc.categories.getHierarchy.useQuery();
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const onToggle = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="rounded-lg border border-border bg-card p-4 shadow-sm sm:p-6">
      <div className="mb-3 flex items-center gap-2">
        <FolderTree className="size-4 text-gold" strokeWidth={1.75} />
        <h2 className="font-heading text-base font-semibold text-foreground">Browse Products by Category</h2>
      </div>
      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-6 rounded" />
          ))}
        </div>
      ) : !tree || tree.length === 0 ? (
        <p className="text-sm text-text-secondary">No categories yet.</p>
      ) : (
        <ul className="max-h-80 overflow-y-auto">
          {tree.map((node) => (
            <CategoryRow key={node.id} node={node} depth={0} expanded={expanded} onToggle={onToggle} />
          ))}
        </ul>
      )}
    </div>
  );
}
