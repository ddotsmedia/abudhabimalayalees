'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Tag, Search } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { authClient } from '@/lib/auth-client';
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
import { ClassifiedCard, CLASSIFIED_CATEGORY_LABELS, CLASSIFIED_CATEGORY_VALUES } from '@/components/classifieds/classified-card';
import { UAE_AREA_VALUES } from '@/server/db/schema/enums';

export function ClassifiedsBrowser() {
  const { data: session } = authClient.useSession();
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string | undefined>(undefined);
  const [uaeArea, setUaeArea] = useState<string | undefined>(undefined);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [searchInput]);

  const { data, isLoading, isFetching } = trpc.classifieds.list.useQuery({
    page,
    search: search || undefined,
    category: category as (typeof CLASSIFIED_CATEGORY_VALUES)[number] | undefined,
    uaeArea: uaeArea as (typeof UAE_AREA_VALUES)[number] | undefined,
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-secondary" />
          <Input
            type="search"
            placeholder="Search listings..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="h-11 rounded-lg bg-card pl-9 text-sm"
          />
        </div>
        <Button
          render={<Link href={session?.user ? '/classifieds/new' : '/login?redirect=/classifieds/new'} />}
          className="hidden shrink-0 bg-gold text-foreground hover:bg-gold/85 sm:inline-flex"
        >
          Post a Listing
        </Button>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Select
          value={category ?? 'all'}
          onValueChange={(value) => {
            setCategory(!value || value === 'all' ? undefined : value);
            setPage(1);
          }}
        >
          <SelectTrigger className="h-10 w-full rounded-lg bg-card">
            <SelectValue placeholder="Any category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any category</SelectItem>
            {CLASSIFIED_CATEGORY_VALUES.map((c) => (
              <SelectItem key={c} value={c}>
                {CLASSIFIED_CATEGORY_LABELS[c]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={uaeArea ?? 'all'}
          onValueChange={(value) => {
            setUaeArea(!value || value === 'all' ? undefined : value);
            setPage(1);
          }}
        >
          <SelectTrigger className="h-10 w-full rounded-lg bg-card">
            <SelectValue placeholder="Any area" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any area</SelectItem>
            {UAE_AREA_VALUES.map((a) => (
              <SelectItem key={a} value={a}>
                {a}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button
        render={<Link href={session?.user ? '/classifieds/new' : '/login?redirect=/classifieds/new'} />}
        className="mb-8 w-full bg-gold text-foreground hover:bg-gold/85 sm:hidden"
      >
        Post a Listing
      </Button>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-56 rounded-lg" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-20 text-center">
          <Tag className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">No listings match your search.</p>
        </div>
      ) : (
        <>
          <div
            className={`grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 ${isFetching ? 'opacity-60' : ''}`}
          >
            {data.items.map((item) => (
              <ClassifiedCard key={item.id} item={item} />
            ))}
          </div>

          {data.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <Button
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <span className="text-sm text-text-secondary">
                Page {data.page} of {data.totalPages}
              </span>
              <Button
                variant="outline"
                disabled={page >= data.totalPages}
                onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
