'use client';

import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { ImageOff, RotateCw } from 'lucide-react';

// Classifieds Phase 7 — 360°-style viewer. The brief's own suggested
// pattern ("photo_001.jpg -> photo_360.jpg") can't actually be detected
// here: `classifieds.create` renames every upload to a random UUID key
// before it ever reaches storage (see classifieds.ts), so no original
// filename survives to pattern-match against, and MAX_PHOTOS (4) is far
// below what a real 360 rig produces (usually 24-36 frames) anyway.
// Rather than change either of those (a real product decision, out of
// scope for this pass — see BLOCKERS.md), this treats upload order itself
// as the "sequence": 3+ photos on a listing enables a drag-to-rotate
// viewer over whatever frames exist, via plain CSS/pointer-events, no
// library. Below 3 photos it's the original click-through gallery.
const MIN_PHOTOS_FOR_ROTATION = 3;
// Pixels of drag before the viewer steps to the next/previous frame —
// tuned by feel, not derived from anything.
const PX_PER_FRAME = 40;

export function ClassifiedGallery({ photoUrls, title }: { photoUrls: string[]; title: string }) {
  const [selected, setSelected] = useState(0);
  const dragState = useRef<{ startX: number; startSelected: number } | null>(null);

  if (photoUrls.length === 0) {
    return (
      <div className="flex aspect-[4/3] w-full items-center justify-center rounded-lg bg-muted text-text-secondary">
        <ImageOff className="size-10" strokeWidth={1.5} />
      </div>
    );
  }

  const canRotate = photoUrls.length >= MIN_PHOTOS_FOR_ROTATION;

  const frameAt = (steps: number) => {
    const n = photoUrls.length;
    return ((dragState.current!.startSelected + steps) % n + n) % n;
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!canRotate) return;
    dragState.current = { startX: e.clientX, startSelected: selected };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragState.current) return;
    const deltaX = e.clientX - dragState.current.startX;
    const steps = Math.round(deltaX / PX_PER_FRAME);
    setSelected(frameAt(-steps));
  };

  const onPointerUp = () => {
    dragState.current = null;
  };

  return (
    <div className="flex flex-col gap-2">
      <div
        className={`relative aspect-[4/3] w-full touch-pan-y overflow-hidden rounded-lg bg-muted ${canRotate ? 'cursor-grab active:cursor-grabbing' : ''}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- local-storage upload, no configured image domain to optimize against */}
        <img src={photoUrls[selected]} alt={title} draggable={false} className="h-full w-full select-none object-cover" />
        {canRotate && (
          <span className="pointer-events-none absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-background/80 px-2.5 py-1 text-xs text-text-secondary">
            <RotateCw className="size-3" />
            Drag to rotate
          </span>
        )}
      </div>
      {photoUrls.length > 1 && (
        <div className="flex gap-2 overflow-x-auto">
          {photoUrls.map((url, i) => (
            <button
              key={url}
              type="button"
              onClick={() => setSelected(i)}
              className={`size-16 shrink-0 overflow-hidden rounded-lg ring-2 transition-colors ${
                i === selected ? 'ring-gold' : 'ring-transparent'
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- local-storage upload, no configured image domain to optimize against */}
              <img src={url} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
