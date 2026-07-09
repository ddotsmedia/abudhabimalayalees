'use client';

import { ChevronLeft, ChevronRight, ImageOff } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

type LightboxImage = {
  id: string;
  title: string;
  caption: string | null;
  url: string;
  tags: string[] | null;
};

export function GalleryLightbox({
  images,
  index,
  onIndexChange,
  onClose,
}: {
  images: LightboxImage[];
  index: number | null;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}) {
  const open = index !== null;
  const image = index !== null ? images[index] : null;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      {image && (
        <DialogContent className="flex max-h-[90vh] w-[92vw] max-w-3xl flex-col overflow-hidden rounded-xl bg-card outline-none">
          <DialogTitle className="sr-only">{image.title}</DialogTitle>
          <div className="relative flex items-center justify-center bg-black">
            {/* eslint-disable-next-line @next/next/no-img-element -- hotlinked/legacy source, no configured image domain to optimize against yet */}
            <img
              src={image.url}
              alt={image.caption ?? image.title}
              className="max-h-[70vh] w-full object-contain"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous image"
                  onClick={() => onIndexChange((index! - 1 + images.length) % images.length)}
                  className="absolute left-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70"
                >
                  <ChevronLeft className="size-5" />
                </button>
                <button
                  type="button"
                  aria-label="Next image"
                  onClick={() => onIndexChange((index! + 1) % images.length)}
                  className="absolute right-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70"
                >
                  <ChevronRight className="size-5" />
                </button>
              </>
            )}
          </div>
          <div className="flex flex-col gap-1.5 px-4 py-3">
            <p className="font-heading text-sm font-semibold text-foreground">{image.title}</p>
            {image.caption && <p className="text-sm text-text-secondary">{image.caption}</p>}
            {image.tags && image.tags.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-1.5">
                {image.tags.map((tag) => (
                  <span key={tag} className="rounded-full bg-muted px-2 py-0.5 text-xs text-text-secondary">
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}

export function GalleryImagePlaceholder() {
  return (
    <div className="flex aspect-square items-center justify-center rounded-lg bg-muted text-text-secondary">
      <ImageOff className="size-6" strokeWidth={1.5} />
    </div>
  );
}
