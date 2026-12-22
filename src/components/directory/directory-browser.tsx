'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Search, SlidersHorizontal, Users, X } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { MemberCard } from '@/components/directory/member-card';
import { DirectoryDiscoverySections } from '@/components/directory/directory-discovery-sections';
import { useTranslations } from '@/lib/i18n/context';

const UAE_AREAS = [
  'Abu Dhabi City',
  'Al Ain',
  'Al Dhafra',
  'Musaffah',
  'Khalifa City',
  'Mohammed Bin Zayed City',
  'Ruwais',
  'Other',
] as const;

export function DirectoryBrowser() {
  const { t } = useTranslations();
  const searchParams = useSearchParams();
  const initialSkill = searchParams.get('skill');
  // SEO Phase 5.3 task 4 -- "/directory/[id] shows 'See all members in
  // [area]' link," which needs /directory itself to actually honor a
  // deep-linked `?area=`. Same "read once via useState's initializer, no
  // separate useEffect" pattern `skill` right below already established
  // for this exact reason (Phase 7.4).
  const initialArea = searchParams.get('area');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [area, setArea] = useState<string | undefined>(initialArea ?? undefined);
  const [skill, setSkill] = useState<string | undefined>(initialSkill ?? undefined);
  const [page, setPage] = useState(1);

  // Debounce the search box — matches the old site's live-filter feel
  // without firing a query on every keystroke.
  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [searchInput]);

  const { data, isLoading, isFetching } = trpc.members.list.useQuery({
    page,
    search: search || undefined,
    area: area as (typeof UAE_AREAS)[number] | undefined,
    skill,
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mb-8 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 start-3 size-4 -translate-y-1/2 text-text-secondary" />
          <Input
            type="search"
            placeholder={t('directory.searchPlaceholder')}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="h-11 rounded-lg bg-card ps-9 text-sm"
          />
        </div>
        <Select
          value={area ?? 'all'}
          onValueChange={(value) => {
            setArea(!value || value === 'all' ? undefined : value);
            setPage(1);
          }}
        >
          <SelectTrigger aria-label="Area" className="h-11 w-full rounded-lg bg-card sm:w-56">
            <SelectValue placeholder={t('directory.allAreas')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('directory.allAreas')}</SelectItem>
            {UAE_AREAS.map((a) => (
              <SelectItem key={a} value={a}>
                {a}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {/* Hyper-Personalization Phase 3.2 -- cross-link to the new
            dedicated search page (skills/industry/location/personality
            filters), not translated like the rest of this bar since the
            search page itself is plain-English-only this phase. */}
        <Link
          href="/directory/search"
          className="flex h-11 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground hover:border-gold hover:text-gold"
        >
          <SlidersHorizontal className="size-4" />
          Advanced Search
        </Link>
      </div>

      {/* Registration Phase 7.4 — clicking a "Trending skills" tag lands
          here with `?skill=<slug>` already applied; shown as a dismissable
          pill rather than silently filtering with no indication why the
          grid below looks different from a plain browse. */}
      {skill && (
        <div className="mb-6 flex items-center gap-2 text-sm text-text-secondary">
          {t('directory.filteringBySkill')}
          <button
            type="button"
            onClick={() => {
              setSkill(undefined);
              setPage(1);
            }}
            className="flex items-center gap-1 rounded-full bg-gold/10 px-2.5 py-1 font-medium text-foreground/90 hover:bg-gold/20"
          >
            {skill}
            <X className="size-3.5" />
          </button>
        </div>
      )}

      <div className="mb-10">
        <DirectoryDiscoverySections />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-44 rounded-lg" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-20 text-center">
          <Users className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">{t('directory.noResults')}</p>
        </div>
      ) : (
        <>
          <div
            className={`grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 ${isFetching ? 'opacity-60' : ''}`}
          >
            {data.items.map((member, index) => (
              <MemberCard key={member.id} member={member} index={index} />
            ))}
          </div>

          {data.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <Button
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                {t('directory.previous')}
              </Button>
              <span className="text-sm text-text-secondary">
                {t('directory.pageOf', { page: data.page, totalPages: data.totalPages })}
              </span>
              <Button
                variant="outline"
                disabled={page >= data.totalPages}
                onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
              >
                {t('directory.next')}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
