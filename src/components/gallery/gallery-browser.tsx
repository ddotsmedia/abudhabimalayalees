'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Images, Tag } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import type { RouterOutputs } from '@/lib/trpc/types';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { GalleryLightbox, GalleryImagePlaceholder } from '@/components/gallery/gallery-lightbox';

export function GalleryBrowser({ initial }: { initial: RouterOutputs['gallery']['list'] }) {
  const [tagInput, setTagInput] = useState('');
  const [tag, setTag] = useState('');
  const [page, setPage] = useState(1);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [brokenIds, setBrokenIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    const id = setTimeout(() => {
      setTag(tagInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [tagInput]);

  const { data, isLoading, isFetching } = trpc.gallery.list.useQuery({
    page,
    tag: tag || undefined,
  }, { initialData: page === 1 && !tag ? initial : undefined });

  const items = data?.items ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mb-8 flex items-center gap-3">
        <div className="relative flex-1 sm:max-w-xs">
          <Tag className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-secondary" />
          <Input
            type="search"
            placeholder="Filter by tag (e.g. onam, cricket)"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            className="h-11 rounded-lg bg-card pl-9 text-sm"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="columns-2 gap-4 sm:columns-3 md:columns-4 [&>*]:mb-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <Skeleton key={i} className="mb-4 aspect-square rounded-lg" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-20 text-center">
          <Images className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">No photos match your filter.</p>
        </div>
      ) : (
        <>
          <div
            className={`columns-2 gap-4 sm:columns-3 md:columns-4 ${isFetching ? 'opacity-60' : ''}`}
          >
            {items.map((image, i) => (
              <button
                key={image.id}
                type="button"
                onClick={() => setLightboxIndex(i)}
                className="mb-4 block w-full break-inside-avoid overflow-hidden rounded-lg ring-1 ring-border transition-transform hover:-translate-y-0.5 hover:shadow-md"
              >
                {brokenIds.has(image.id) ? (
                  <GalleryImagePlaceholder />
                ) : image.width && image.height && image.url.startsWith('/') ? (
                  // Optimization Phase 2 — next/image needs real
                  // width/height to render this masonry grid's own
                  // per-image aspect ratio without layout shift (`fill`
                  // mode needs a pre-sized parent, which a true masonry
                  // layout doesn't have — see gallery.ts schema's own
                  // comment). Only every upload from this phase onward
                  // has stored dimensions *and* a same-origin URL — a
                  // pre-existing row, or a genuinely external hotlink
                  // (this table's own legacy migration path), falls
                  // through to the plain `<img>` below instead of
                  // guessing dimensions or proxying an arbitrary host
                  // through Next's image optimizer.
                  <Image
                    src={image.url}
                    alt={image.caption ?? image.title}
                    width={image.width}
                    height={image.height}
                    sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, 25vw"
                    className="h-auto w-full object-cover"
                    onError={() => setBrokenIds((prev) => new Set(prev).add(image.id))}
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element -- hotlinked/legacy source or no stored dimensions, no configured image domain to optimize against yet
                  <img
                    src={image.url}
                    alt={image.caption ?? image.title}
                    loading="lazy"
                    className="w-full object-cover"
                    onError={() => setBrokenIds((prev) => new Set(prev).add(image.id))}
                  />
                )}
              </button>
            ))}
          </div>

          <GalleryLightbox
            images={items}
            index={lightboxIndex}
            onIndexChange={setLightboxIndex}
            onClose={() => setLightboxIndex(null)}
          />

          {data && data.totalPages > 1 && (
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
