'use client';

import { useMemo, useState } from 'react';
import { Search, Plus, CheckCircle2, XCircle } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ProfessionsTable, type ProfessionRow } from '@/components/admin/professions-table';
import { ProfessionModal, PROFESSION_CATEGORY_LABELS, type ProfessionFormValue } from '@/components/admin/profession-modal';
import { PROFESSION_CATEGORY_VALUES } from '@/server/db/schema/enums';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

type CategoryFilter = 'all' | (typeof PROFESSION_CATEGORY_VALUES)[number];

export function AdminProfessionsManager() {
  const utils = trpc.useUtils();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProfessionRow | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const { data, isLoading } = trpc.admin.getProfessions.useQuery();

  const invalidate = () => utils.admin.getProfessions.invalidate();

  const createProfession = trpc.admin.createProfession.useMutation({
    onSuccess: () => {
      invalidate();
      setModalOpen(false);
      setFormError(null);
    },
    onError: (err) => setFormError(err.message),
  });
  const updateProfession = trpc.admin.updateProfession.useMutation({
    onSuccess: () => {
      invalidate();
      setModalOpen(false);
      setFormError(null);
    },
    onError: (err) => setFormError(err.message),
  });
  const deleteProfession = trpc.admin.deleteProfession.useMutation({ onSuccess: invalidate });
  const toggleActive = trpc.admin.toggleProfessionActive.useMutation({ onSuccess: invalidate });

  const isMutating = deleteProfession.isPending || toggleActive.isPending;

  const filteredRows: ProfessionRow[] = useMemo(() => {
    const rows = data?.professions ?? [];
    const term = search.trim().toLowerCase();
    return rows.filter((r) => {
      const matchesCategory = categoryFilter === 'all' || r.category === categoryFilter;
      const matchesSearch =
        !term || r.name.toLowerCase().includes(term) || PROFESSION_CATEGORY_LABELS[r.category].toLowerCase().includes(term);
      return matchesCategory && matchesSearch;
    });
  }, [data, search, categoryFilter]);

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    setSelectedIds((prev) => {
      const allSelected = filteredRows.length > 0 && filteredRows.every((r) => prev.has(r.id));
      if (allSelected) return new Set();
      return new Set(filteredRows.map((r) => r.id));
    });
  }

  async function bulkSetActive(isActive: boolean) {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    await Promise.all(ids.map((id) => toggleActive.mutateAsync({ id, isActive })));
    setSelectedIds(new Set());
  }

  function openCreateModal() {
    setEditing(null);
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(row: ProfessionRow) {
    setEditing(row);
    setFormError(null);
    setModalOpen(true);
  }

  function handleModalSubmit(value: ProfessionFormValue) {
    if (editing) {
      updateProfession.mutate({
        id: editing.id,
        updates: {
          name: value.name,
          description: value.description || null,
          icon: value.icon || null,
          category: value.category,
          isActive: value.isActive,
        },
      });
    } else {
      createProfession.mutate({
        name: value.name,
        description: value.description || undefined,
        icon: value.icon || undefined,
        category: value.category,
      });
    }
  }

  function handleDelete(row: ProfessionRow) {
    if (confirm(`Delete profession "${row.name}"? It will be hidden from registration but can be restored by an engineer if needed.`)) {
      deleteProfession.mutate({ id: row.id });
    }
  }

  const initialValue: ProfessionFormValue | null = editing
    ? {
        id: editing.id,
        name: editing.name,
        description: editing.description ?? '',
        icon: editing.icon ?? '',
        category: editing.category,
        isActive: editing.isActive,
      }
    : null;

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Professions</h1>
          <p className="mt-1 text-sm text-text-secondary">
            {data ? `${data.professions.length} total` : 'Loading...'} — controls the profession picker shown during registration.
          </p>
        </div>
        <Button type="button" onClick={openCreateModal} className="bg-gold text-gold-foreground hover:bg-gold/85">
          <Plus className="size-4" />
          Add profession
        </Button>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-secondary" />
          <Input
            type="search"
            placeholder="Search name or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 rounded-lg bg-card pl-9 text-sm"
          />
        </div>
        <Select value={categoryFilter} onValueChange={(v) => v && setCategoryFilter(v as CategoryFilter)}>
          <SelectTrigger aria-label="Category" className="h-10 w-48 rounded-lg bg-card text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {PROFESSION_CATEGORY_VALUES.map((c) => (
              <SelectItem key={c} value={c}>
                {PROFESSION_CATEGORY_LABELS[c]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {selectedIds.size > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-gold/40 bg-gold/5 px-4 py-2.5">
          <span className="text-sm font-medium text-foreground">{selectedIds.size} selected</span>
          <Button type="button" variant="outline" size="sm" disabled={isMutating} onClick={() => bulkSetActive(true)}>
            <CheckCircle2 className="size-3.5" />
            Activate
          </Button>
          <Button type="button" variant="outline" size="sm" disabled={isMutating} onClick={() => bulkSetActive(false)}>
            <XCircle className="size-3.5" />
            Deactivate
          </Button>
          <button type="button" className="ml-auto text-xs text-text-secondary hover:underline" onClick={() => setSelectedIds(new Set())}>
            Clear selection
          </button>
        </div>
      )}

      <ProfessionsTable
        rows={filteredRows}
        isLoading={isLoading}
        selectedIds={selectedIds}
        onToggleSelect={toggleSelect}
        onToggleSelectAll={toggleSelectAll}
        onEdit={openEditModal}
        onDelete={handleDelete}
        onToggleActive={(row) => toggleActive.mutate({ id: row.id, isActive: !row.isActive })}
        isMutating={isMutating}
      />

      <ProfessionModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        initialValue={initialValue}
        onSubmit={handleModalSubmit}
        isSubmitting={createProfession.isPending || updateProfession.isPending}
        error={formError}
      />
    </div>
  );
}
