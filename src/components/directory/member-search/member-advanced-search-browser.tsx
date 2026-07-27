'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { BookmarkPlus, Settings, SlidersHorizontal, Trash2, Users, X } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { authClient } from '@/lib/auth-client';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MemberSearchCard } from '@/components/directory/member-search/member-search-card';
import { MemberSearchFilters, type MemberSearchFilterValues, MEMBERSHIP_TYPE_LABELS } from '@/components/directory/member-search/member-search-filters';
import { MemberSearchFilterDrawer } from '@/components/directory/member-search/member-search-filter-drawer';
import { CAREER_LEVEL_LABELS, type CareerLevel } from '@/lib/career-level';
import { WORK_STYLE_LABELS } from '@/lib/personality/labels';
import type { WorkStyle } from '@/lib/personality/questions';

const SORT_VALUES = ['relevance', 'newest', 'name', 'profile_strength'] as const;
type SortBy = (typeof SORT_VALUES)[number];
const SORT_LABELS: Record<SortBy, string> = {
  relevance: 'Relevance',
  newest: 'Newest',
  name: 'Name (A-Z)',
  profile_strength: 'Profile strength',
};

const EMPTY_FILTERS: MemberSearchFilterValues = {
  skills: [],
  occupation: '',
  company: '',
  uaeAreas: [],
  keralaDistricts: [],
  careerLevel: undefined,
  personalityWorkStyle: undefined,
  membershipType: undefined,
  hasBusiness: undefined,
  minProfileStrength: undefined,
};

type SavedFilters = Partial<MemberSearchFilterValues> & { sortBy?: SortBy };

// Hyper-Personalization Phase 3.2 -- the /directory/search page's main
// client component. Deliberately lives at /directory/search, not the
// task's own literal "/members/search" -- this app's real member browse
// route has always been /directory (see /directory/page.tsx and every
// prior Registration-track phase), and there is no "/members" section
// anywhere in this codebase to nest under. See BLOCKERS.md.
export function MemberAdvancedSearchBrowser() {
  const { data: session } = authClient.useSession();
  const utils = trpc.useUtils();

  const [occupationInput, setOccupationInput] = useState('');
  const [companyInput, setCompanyInput] = useState('');
  const [filters, setFilters] = useState<MemberSearchFilterValues>(EMPTY_FILTERS);
  const [sortBy, setSortBy] = useState<SortBy>('relevance');
  const [page, setPage] = useState(1);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [saveTitle, setSaveTitle] = useState('');
  const [manageOpen, setManageOpen] = useState(false);

  // Debounced free-text fields, same 300ms feel as directory-browser.tsx
  // and business-directory's own advanced-search-browser.tsx.
  useEffect(() => {
    const id = setTimeout(() => {
      setFilters((f) => ({ ...f, occupation: occupationInput }));
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [occupationInput]);
  useEffect(() => {
    const id = setTimeout(() => {
      setFilters((f) => ({ ...f, company: companyInput }));
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [companyInput]);

  function setFilter<K extends keyof MemberSearchFilterValues>(key: K, value: MemberSearchFilterValues[K]) {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  }

  function clearAll() {
    setFilters(EMPTY_FILTERS);
    setOccupationInput('');
    setCompanyInput('');
    setSortBy('relevance');
    setPage(1);
  }

  const skillsCatalog = trpc.members.listSkillsCatalog.useQuery();

  const { data, isLoading, isFetching } = trpc.members.advancedSearch.useQuery({
    page,
    skills: filters.skills.length > 0 ? filters.skills : undefined,
    occupation: filters.occupation || undefined,
    company: filters.company || undefined,
    uaeAreas: filters.uaeAreas.length > 0 ? filters.uaeAreas : undefined,
    keralaDistricts: filters.keralaDistricts.length > 0 ? filters.keralaDistricts : undefined,
    careerLevel: filters.careerLevel,
    personalityWorkStyle: filters.personalityWorkStyle,
    membershipType: filters.membershipType,
    hasBusiness: filters.hasBusiness,
    minProfileStrength: filters.minProfileStrength,
    sortBy,
  });

  const savedSearches = trpc.members.getSavedSearches.useQuery(undefined, { enabled: !!session?.user });
  const saveSearch = trpc.members.saveSearch.useMutation({
    onSuccess: () => {
      utils.members.getSavedSearches.invalidate();
      setSaveDialogOpen(false);
      setSaveTitle('');
    },
  });
  const deleteSavedSearch = trpc.members.deleteSavedSearch.useMutation({
    onSuccess: () => utils.members.getSavedSearches.invalidate(),
  });

  function onSaveSubmit(e: FormEvent) {
    e.preventDefault();
    if (!saveTitle.trim()) return;
    saveSearch.mutate({ title: saveTitle.trim(), filters: { ...filters, sortBy } });
  }

  function applySavedSearch(raw: unknown) {
    const f = (raw ?? {}) as SavedFilters;
    const next: MemberSearchFilterValues = { ...EMPTY_FILTERS, ...f };
    setFilters(next);
    setOccupationInput(next.occupation);
    setCompanyInput(next.company);
    setSortBy(f.sortBy ?? 'relevance');
    setPage(1);
    setManageOpen(false);
  }

  // Every active filter as a removable chip -- task 5's own "active
  // filter chips." Each chip's onRemove clears exactly that one filter
  // (or, for multi-selects, just that one selected value).
  const chips = useMemo(() => {
    const list: { key: string; label: string; onRemove: () => void }[] = [];
    if (filters.occupation) list.push({ key: 'occupation', label: `Occupation: ${filters.occupation}`, onRemove: () => { setFilter('occupation', ''); setOccupationInput(''); } });
    if (filters.company) list.push({ key: 'company', label: `Company: ${filters.company}`, onRemove: () => { setFilter('company', ''); setCompanyInput(''); } });
    if (filters.careerLevel) list.push({ key: 'careerLevel', label: CAREER_LEVEL_LABELS[filters.careerLevel as CareerLevel], onRemove: () => setFilter('careerLevel', undefined) });
    if (filters.personalityWorkStyle) list.push({ key: 'workStyle', label: WORK_STYLE_LABELS[filters.personalityWorkStyle as WorkStyle], onRemove: () => setFilter('personalityWorkStyle', undefined) });
    if (filters.membershipType) list.push({ key: 'membershipType', label: MEMBERSHIP_TYPE_LABELS[filters.membershipType as keyof typeof MEMBERSHIP_TYPE_LABELS], onRemove: () => setFilter('membershipType', undefined) });
    if (filters.hasBusiness !== undefined) list.push({ key: 'hasBusiness', label: filters.hasBusiness ? 'Has a business' : 'No business', onRemove: () => setFilter('hasBusiness', undefined) });
    if (filters.minProfileStrength !== undefined) list.push({ key: 'minStrength', label: `Strength ≥ ${filters.minProfileStrength}%`, onRemove: () => setFilter('minProfileStrength', undefined) });
    filters.uaeAreas.forEach((area) => list.push({ key: `area-${area}`, label: area, onRemove: () => setFilter('uaeAreas', filters.uaeAreas.filter((a) => a !== area)) }));
    filters.keralaDistricts.forEach((d) => list.push({ key: `district-${d}`, label: d, onRemove: () => setFilter('keralaDistricts', filters.keralaDistricts.filter((x) => x !== d)) }));
    filters.skills.forEach((slug) => {
      const skill = skillsCatalog.data?.find((s) => s.slug === slug);
      list.push({ key: `skill-${slug}`, label: skill?.name ?? slug, onRemove: () => setFilter('skills', filters.skills.filter((s) => s !== slug)) });
    });
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- setFilter is a stable closure over the same setFilters/setPage state setters, not real changing state
  }, [filters, skillsCatalog.data]);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 lg:flex-row">
      <div className="min-w-0 flex-1">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Input
            placeholder="Occupation..."
            value={occupationInput}
            onChange={(e) => setOccupationInput(e.target.value)}
            className="h-10 w-full rounded-lg bg-card sm:w-48"
          />
          <Input
            placeholder="Company..."
            value={companyInput}
            onChange={(e) => setCompanyInput(e.target.value)}
            className="h-10 w-full rounded-lg bg-card sm:w-48"
          />
          <Select value={sortBy} onValueChange={(v) => { if (!v) return; setSortBy(v as SortBy); setPage(1); }}>
            <SelectTrigger className="h-10 w-full rounded-lg bg-card sm:w-52">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              {SORT_VALUES.map((s) => (
                <SelectItem key={s} value={s}>
                  Sort: {SORT_LABELS[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Task 3's own "mobile: slide-out drawer" -- the persistent
              sidebar below is hidden below `lg`, this trigger takes its
              place. */}
          <Button type="button" variant="outline" size="sm" className="lg:hidden" onClick={() => setDrawerOpen(true)}>
            <SlidersHorizontal className="size-3.5" />
            Filters{chips.length > 0 ? ` (${chips.length})` : ''}
          </Button>

          {session?.user && (
            <Button type="button" variant="outline" size="sm" onClick={() => setSaveDialogOpen(true)}>
              <BookmarkPlus className="size-3.5" />
              Save this search
            </Button>
          )}
          {session?.user && !!savedSearches.data?.length && (
            <Button type="button" variant="ghost" size="sm" onClick={() => setManageOpen(true)}>
              <Settings className="size-3.5" />
              Saved searches ({savedSearches.data.length})
            </Button>
          )}
        </div>

        {chips.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {chips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.onRemove}
                className="flex items-center gap-1 rounded-full bg-gold/10 px-2.5 py-1 text-xs font-medium text-foreground/90 hover:bg-gold/20"
              >
                {chip.label}
                <X className="size-3" />
              </button>
            ))}
            <button type="button" onClick={clearAll} className="text-xs font-medium text-text-secondary underline hover:text-foreground">
              Clear all filters
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-56 rounded-lg" />
            ))}
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-20 text-center">
            <Users className="size-10 text-text-secondary" strokeWidth={1.5} />
            <p className="text-text-secondary">No members match your search.</p>
          </div>
        ) : (
          <>
            {/* Task 5's own "search results count badge." */}
            <p className="mb-3 text-sm text-text-secondary">
              <span className="rounded-full bg-border/60 px-2 py-0.5 font-medium text-foreground">{data.total}</span>{' '}
              member{data.total === 1 ? '' : 's'} found
            </p>
            <div className={`grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 ${isFetching ? 'opacity-60' : ''}`}>
              {data.items.map((member) => (
                <MemberSearchCard key={member.id} member={member} />
              ))}
            </div>

            {data.totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-3">
                <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                  Previous
                </Button>
                <span className="text-sm text-text-secondary">
                  Page {data.page} of {data.totalPages}
                </span>
                <Button variant="outline" disabled={page >= data.totalPages} onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}>
                  Next
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Desktop persistent sidebar -- hidden below `lg`, replaced by the
          drawer trigger above. */}
      <aside className="hidden w-64 shrink-0 lg:block">
        <MemberSearchFilters values={filters} onChange={setFilter} skillOptions={skillsCatalog.data ?? []} />
      </aside>

      <MemberSearchFilterDrawer open={drawerOpen} onOpenChange={setDrawerOpen}>
        <MemberSearchFilters values={filters} onChange={setFilter} skillOptions={skillsCatalog.data ?? []} />
      </MemberSearchFilterDrawer>

      <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
        <DialogContent className="w-[92vw] max-w-sm rounded-xl bg-card p-6">
          <DialogTitle>Save this search</DialogTitle>
          <form onSubmit={onSaveSubmit} className="mt-4 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="member-search-title">Name</Label>
              <Input
                id="member-search-title"
                value={saveTitle}
                onChange={(e) => setSaveTitle(e.target.value)}
                placeholder="e.g. Senior engineers in Dubai"
                autoFocus
                required
              />
            </div>
            {saveSearch.error && <p className="text-sm text-error">{saveSearch.error.message}</p>}
            <Button type="submit" disabled={saveSearch.isPending} className="bg-gold text-foreground hover:bg-gold/85">
              {saveSearch.isPending ? 'Saving...' : 'Save search'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={manageOpen} onOpenChange={setManageOpen}>
        <DialogContent className="max-h-[85vh] w-[92vw] max-w-lg overflow-y-auto rounded-xl bg-card p-6">
          <DialogTitle>Saved searches</DialogTitle>
          <div className="mt-4 flex flex-col gap-3">
            {!savedSearches.data?.length && <p className="text-sm text-text-secondary">No saved searches yet.</p>}
            {savedSearches.data?.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-2 rounded-lg border border-border p-3">
                <button
                  type="button"
                  onClick={() => applySavedSearch(s.queryFilters)}
                  className="min-w-0 flex-1 truncate text-left text-sm font-medium text-foreground hover:text-gold"
                >
                  {s.title}
                </button>
                <Button
                  variant="destructive"
                  size="icon-sm"
                  aria-label="Delete saved search"
                  onClick={() => {
                    if (confirm(`Delete saved search "${s.title}"?`)) deleteSavedSearch.mutate({ id: s.id });
                  }}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
