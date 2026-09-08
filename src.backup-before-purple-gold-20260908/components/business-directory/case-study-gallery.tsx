'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { CardCarousel } from '@/components/directory/card-carousel';

// Business Directory Phase 1.4 task 3 — "gallery carousel." Inline
// horizontal scroll-snap thumbnails (CardCarousel, Registration Phase
// 7.4 — no JS carousel library exists in this app, matching its
// mobile-first "swipe through cards" precedent) that open into a
// prev/next lightbox on tap, same Dialog-based pattern as the Community
// Gallery's own `GalleryLightbox` — simplified here since
// `gallery_photos` is a plain `string[]` with no per-photo caption/tags.
export function CaseStudyGallery({ photos, title }: { photos: string[]; title: string }) {
  const [index, setIndex] = useState<number | null>(null);

  if (photos.length === 0) return null;

  return (
    <>
      <CardCarousel>
        {photos.map((url, i) => (
          <button key={url} type="button" onClick={() => setIndex(i)} className="relative size-28 shrink-0 snap-start overflow-hidden rounded-lg">
            <Image src={url} alt={`${title} — photo ${i + 1}`} fill sizes="112px" className="object-cover" />
          </button>
        ))}
      </CardCarousel>

      <Dialog open={index !== null} onOpenChange={(open) => !open && setIndex(null)}>
        {index !== null && (
          <DialogContent className="flex max-h-[90vh] w-[92vw] max-w-3xl flex-col overflow-hidden rounded-xl bg-card p-0 outline-none">
            <DialogTitle className="sr-only">{title} — photo {index + 1}</DialogTitle>
            <div className="relative flex aspect-video items-center justify-center bg-black">
              <Image src={photos[index]!} alt={`${title} — photo ${index + 1}`} fill sizes="90vw" className="object-contain" />
              {photos.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous photo"
                    onClick={() => setIndex((i) => (i! - 1 + photos.length) % photos.length)}
                    className="absolute left-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70"
                  >
                    <ChevronLeft className="size-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next photo"
                    onClick={() => setIndex((i) => (i! + 1) % photos.length)}
                    className="absolute right-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70"
                  >
                    <ChevronRight className="size-5" />
                  </button>
                </>
              )}
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
