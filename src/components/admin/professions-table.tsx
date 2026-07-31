'use client';

import { Pencil, Trash2, Briefcase } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { PROFESSION_CATEGORY_LABELS } from '@/components/admin/profession-modal';
import type { PROFESSION_CATEGORY_VALUES } from '@/server/db/schema/enums';

export type ProfessionRow = {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  category: (typeof PROFESSION_CATEGORY_VALUES)[number];
  isActive: boolean;
};

// Dynamic Profession/Role Management — this app's own table convention
// (see AdminNewsManager/AdminMembersManager) is a stack of bordered
// "row cards," not a literal HTML <table> — no admin manager anywhere
// in this codebase uses one, so this component matches that existing
// pattern rather than introducing a new one. Bulk-select checkboxes are
// genuinely new (no existing admin manager has any), added here for
// this task's own "activate/deactivate multiple selected rows"
// requirement.
export function ProfessionsTable({
  rows,
  isLoading,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onEdit,
  onDelete,
  onToggleActive,
  isMutating,
}: {
  rows: ProfessionRow[];
  isLoading: boolean;
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
  onEdit: (row: ProfessionRow) => void;
  onDelete: (row: ProfessionRow) => void;
  onToggleActive: (row: ProfessionRow) => void;
  isMutating: boolean;
}) {
  if (isLoading) {
    return (
      <div className="mt-6 flex flex-col gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-16 rounded-lg" />
        ))}
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="mt-16 flex flex-col items-center gap-3 text-center">
        <Briefcase className="size-10 text-text-secondary" strokeWidth={1.5} />
        <p className="text-text-secondary">No professions match.</p>
      </div>
    );
  }

  const allSelected = rows.length > 0 && rows.every((r) => selectedIds.has(r.id));

  return (
    <div className="mt-6 flex flex-col gap-2">
      <div className="flex items-center gap-3 px-1">
        <Checkbox
          aria-label="Select all professions"
          checked={allSelected}
          onCheckedChange={onToggleSelectAll}
        />
        <span className="text-xs text-text-secondary">Select all</span>
      </div>

      {rows.map((p) => (
        <div
          key={p.id}
          className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex min-w-0 items-center gap-3">
            <Checkbox
              aria-label={`Select ${p.name}`}
              checked={selectedIds.has(p.id)}
              onCheckedChange={() => onToggleSelect(p.id)}
            />
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gold/10 text-xl">
              {p.icon || <Briefcase className="size-5 text-gold" strokeWidth={1.75} />}
            </div>
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-1.5 truncate font-medium text-foreground">
                {p.name}
                <span className="rounded-full bg-gold/15 px-1.5 py-0.5 text-[0.65rem] font-medium text-gold-text">
                  {PROFESSION_CATEGORY_LABELS[p.category]}
                </span>
              </p>
              <p className="truncate text-sm text-text-secondary">
                {p.description || 'No description'}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isMutating}
              onClick={() => onToggleActive(p)}
            >
              {p.isActive ? 'Active' : 'Inactive'}
            </Button>
            <Button variant="outline" size="sm" onClick={() => onEdit(p)}>
              <Pencil className="size-3.5" />
              Edit
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={isMutating}
              onClick={() => onDelete(p)}
            >
              <Trash2 className="size-3.5" />
              Delete
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
