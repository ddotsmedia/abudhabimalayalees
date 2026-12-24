'use client';

import { useState } from 'react';
import { Newspaper } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import type { RouterOutputs } from '@/lib/trpc/types';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { NewsCard, NEWS_CATEGORY_LABELS } from '@/components/news/news-card';
import { postCategoryEnum } from '@/server/db/schema/enums';

/** `initial` is page 1 from the server, so the posts are in the page itself for search engines and AI tools. */
export function NewsBrowser({ initial }: { initial: RouterOutputs['news']['list'] }) {
  const [category, setCategory] = useState<string | undefined>(undefined);
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching } = trpc.news.list.useQuery({
    page,
    category: category as (typeof postCategoryEnum.enumValues)[number] | undefined,
  }, { initialData: page === 1 && !category ? initial : undefined });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mb-8 max-w-xs">
        <Select
          value={category ?? 'all'}
          onValueChange={(value) => {
            setCategory(!value || value === 'all' ? undefined : value);
            setPage(1);
          }}
        >
          <SelectTrigger aria-label="Category" className="h-10 w-full rounded-lg bg-card">
            <SelectValue placeholder="Any category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any category</SelectItem>
            {postCategoryEnum.enumValues.map((c) => (
              <SelectItem key={c} value={c}>
                {NEWS_CATEGORY_LABELS[c] ?? c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-64 rounded-lg" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-20 text-center">
          <Newspaper className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">No posts yet — check back soon.</p>
        </div>
      ) : (
        <>
          <div
            className={`grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 ${isFetching ? 'opacity-60' : ''}`}
          >
            {data.items.map((post) => (
              <NewsCard key={post.id} post={post} />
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
