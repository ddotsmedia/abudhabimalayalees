'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

const PREVIEW_SIZE = 288;
const OUTPUT_SIZE = 400;

export type CroppedPhoto = { dataBase64: string; contentType: 'image/jpeg'; filename: string };

// Registration Phase 2.3 — crop/reposition/zoom before upload, output a
// fixed 400x400 JPEG (task 2's "auto-compress to 400x400px"). No image
// library exists anywhere in this codebase (server-side uploads are
// stored as-is everywhere else too — gallery, classifieds, businesses),
// so this is plain <canvas>, not a cropper dependency. See BLOCKERS.md
// for why the 400x400/compression guarantee is enforced here
// (client-side) and not re-verified server-side.
export function PhotoCropModal({
  file,
  onCancel,
  onConfirm,
}: {
  file: File | null;
  onCancel: () => void;
  onConfirm: (result: CroppedPhoto) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [baseScale, setBaseScale] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ startX: number; startY: number; offset: { x: number; y: number } } | null>(null);

  useEffect(() => {
    if (!file) {
      imgRef.current = null;
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setBaseScale(Math.max(PREVIEW_SIZE / img.naturalWidth, PREVIEW_SIZE / img.naturalHeight));
      setZoom(1);
      setOffset({ x: 0, y: 0 });
    };
    img.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const clampOffset = (candidate: { x: number; y: number }, scale: number) => {
    const img = imgRef.current;
    if (!img) return candidate;
    const maxX = Math.max(0, (img.naturalWidth * scale - PREVIEW_SIZE) / 2);
    const maxY = Math.max(0, (img.naturalHeight * scale - PREVIEW_SIZE) / 2);
    return { x: Math.min(maxX, Math.max(-maxX, candidate.x)), y: Math.min(maxY, Math.max(-maxY, candidate.y)) };
  };

  const draw = (ctx: CanvasRenderingContext2D, size: number, scale: number, off: { x: number; y: number }) => {
    const img = imgRef.current;
    ctx.clearRect(0, 0, size, size);
    if (!img) return;
    const ratio = size / PREVIEW_SIZE;
    ctx.save();
    ctx.translate(size / 2 + off.x * ratio, size / 2 + off.y * ratio);
    ctx.scale(scale * ratio, scale * ratio);
    ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    ctx.restore();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    draw(ctx, PREVIEW_SIZE, baseScale * zoom, offset);
  }, [baseScale, zoom, offset]);

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { startX: e.clientX, startY: e.clientY, offset };
  };
  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset(clampOffset({ x: dragRef.current.offset.x + dx, y: dragRef.current.offset.y + dy }, baseScale * zoom));
  };
  const onPointerUp = () => {
    dragRef.current = null;
  };

  // Registration Phase 8.2 — the canvas above is pointer-only (drag to
  // reposition); this is the keyboard equivalent (WCAG 2.1.1). Direction
  // matches the drag gesture: ArrowLeft reveals more of the image's left
  // side (image shifts right, same as `offset.x` increasing on a
  // rightward drag).
  const PAN_STEP = 10;
  const onCanvasKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    const deltas: Partial<Record<string, { x: number; y: number }>> = {
      ArrowLeft: { x: PAN_STEP, y: 0 },
      ArrowRight: { x: -PAN_STEP, y: 0 },
      ArrowUp: { x: 0, y: PAN_STEP },
      ArrowDown: { x: 0, y: -PAN_STEP },
    };
    const delta = deltas[e.key];
    if (!delta) return;
    e.preventDefault();
    setOffset((prev) => clampOffset({ x: prev.x + delta.x, y: prev.y + delta.y }, baseScale * zoom));
  };

  const onZoomChange = (next: number) => {
    setZoom(next);
    setOffset((prev) => clampOffset(prev, baseScale * next));
  };

  const onSave = () => {
    const output = document.createElement('canvas');
    output.width = OUTPUT_SIZE;
    output.height = OUTPUT_SIZE;
    const ctx = output.getContext('2d');
    if (!ctx) return;
    draw(ctx, OUTPUT_SIZE, baseScale * zoom, offset);
    const dataUrl = output.toDataURL('image/jpeg', 0.85);
    onConfirm({ dataBase64: dataUrl.split(',')[1] ?? '', contentType: 'image/jpeg', filename: 'profile-photo.jpg' });
  };

  return (
    <Dialog open={!!file} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="w-[92vw] max-w-sm rounded-xl bg-card p-6">
        <DialogTitle>Crop your photo</DialogTitle>
        <div className="mt-4 flex flex-col items-center gap-4">
          <canvas
            ref={canvasRef}
            width={PREVIEW_SIZE}
            height={PREVIEW_SIZE}
            tabIndex={0}
            aria-label="Photo crop area. Drag with a pointer, or use arrow keys, to reposition."
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={onPointerUp}
            onKeyDown={onCanvasKeyDown}
            className="cursor-move touch-none rounded-full border border-border outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            style={{ touchAction: 'none' }}
          />
          <div className="flex w-full items-center gap-2">
            <label htmlFor="photoCropZoom" className="text-xs text-text-secondary">
              Zoom
            </label>
            <input
              id="photoCropZoom"
              type="range"
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              onChange={(e) => onZoomChange(Number(e.target.value))}
              className="flex-1 accent-gold"
            />
          </div>
          <p className="text-center text-xs text-text-secondary">Drag, or use arrow keys, to reposition. Use the slider to zoom.</p>
          <div className="flex w-full gap-2">
            <Button type="button" variant="outline" className="flex-1" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="button" className="flex-1 bg-gold text-gold-foreground hover:bg-gold/85" onClick={onSave}>
              Save crop
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
