'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

const PREVIEW_W = 320;
const PREVIEW_H = 80;
const OUTPUT_W = 1200;
const OUTPUT_H = 300;

export type CroppedCover = { dataBase64: string; contentType: 'image/jpeg'; filename: string; attribution?: string };

// Registration Phase 6.2 — banner-ratio (4:1) sibling of
// PhotoCropModal (Phase 2.3). Rectangular rather than that component's
// fixed-square canvas, so the pan/zoom/draw math is generalized to
// separate width/height instead of reusing PhotoCropModal's single
// `size` parameter — not a shared component, same "one dedicated modal
// per aspect ratio" precedent PhotoCropModal itself set. Outputs a fixed
// 1200x300 JPEG (task 2's "auto-resize to 1200x300px"); same
// client-side-only guarantee as PhotoCropModal (no image-processing
// library anywhere in this codebase) — see BLOCKERS.md.
export function CoverCropModal({
  file,
  onCancel,
  onConfirm,
}: {
  file: File | null;
  onCancel: () => void;
  onConfirm: (result: CroppedCover) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [baseScale, setBaseScale] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [attribution, setAttribution] = useState('');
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
      setBaseScale(Math.max(PREVIEW_W / img.naturalWidth, PREVIEW_H / img.naturalHeight));
      setZoom(1);
      setOffset({ x: 0, y: 0 });
    };
    img.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const clampOffset = (candidate: { x: number; y: number }, scale: number) => {
    const img = imgRef.current;
    if (!img) return candidate;
    const maxX = Math.max(0, (img.naturalWidth * scale - PREVIEW_W) / 2);
    const maxY = Math.max(0, (img.naturalHeight * scale - PREVIEW_H) / 2);
    return { x: Math.min(maxX, Math.max(-maxX, candidate.x)), y: Math.min(maxY, Math.max(-maxY, candidate.y)) };
  };

  const draw = (ctx: CanvasRenderingContext2D, w: number, h: number, scale: number, off: { x: number; y: number }) => {
    const img = imgRef.current;
    ctx.clearRect(0, 0, w, h);
    if (!img) return;
    const ratio = w / PREVIEW_W;
    ctx.save();
    ctx.translate(w / 2 + off.x * ratio, h / 2 + off.y * ratio);
    ctx.scale(scale * ratio, scale * ratio);
    ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    ctx.restore();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    draw(ctx, PREVIEW_W, PREVIEW_H, baseScale * zoom, offset);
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

  // Registration Phase 8.2 — same keyboard-pan equivalent as
  // PhotoCropModal (WCAG 2.1.1); this canvas was pointer-only before.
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
    output.width = OUTPUT_W;
    output.height = OUTPUT_H;
    const ctx = output.getContext('2d');
    if (!ctx) return;
    draw(ctx, OUTPUT_W, OUTPUT_H, baseScale * zoom, offset);
    const dataUrl = output.toDataURL('image/jpeg', 0.85);
    onConfirm({
      dataBase64: dataUrl.split(',')[1] ?? '',
      contentType: 'image/jpeg',
      filename: 'cover-photo.jpg',
      attribution: attribution.trim() || undefined,
    });
  };

  return (
    <Dialog open={!!file} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="w-[92vw] max-w-md rounded-xl bg-card p-6">
        <DialogTitle>Crop your cover photo</DialogTitle>
        <div className="mt-4 flex flex-col items-center gap-4">
          <canvas
            ref={canvasRef}
            width={PREVIEW_W}
            height={PREVIEW_H}
            tabIndex={0}
            aria-label="Cover photo crop area. Drag with a pointer, or use arrow keys, to reposition."
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={onPointerUp}
            onKeyDown={onCanvasKeyDown}
            className="w-full max-w-full cursor-move touch-none rounded-lg border border-border outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            style={{ touchAction: 'none', aspectRatio: `${OUTPUT_W} / ${OUTPUT_H}` }}
          />
          <div className="flex w-full items-center gap-2">
            <label htmlFor="coverCropZoom" className="text-xs text-text-secondary">
              Zoom
            </label>
            <input
              id="coverCropZoom"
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

          <div className="flex w-full flex-col gap-1.5">
            <Label htmlFor="coverAttribution">Photo credit (optional)</Label>
            <Input
              id="coverAttribution"
              value={attribution}
              onChange={(e) => setAttribution(e.target.value)}
              placeholder="e.g. Photo by Jane Doe"
              maxLength={200}
            />
          </div>

          <div className="flex w-full gap-2">
            <Button type="button" variant="outline" className="flex-1" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="button" className="flex-1 bg-gold text-gold-foreground hover:bg-gold/85" onClick={onSave}>
              Save cover
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
