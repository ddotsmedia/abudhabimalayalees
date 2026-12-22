'use client';

import { useRef, useState, type PointerEvent } from 'react';
import { Eraser, Loader2, UploadCloud } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Business Registration Steps 5-7 — Step 5's "Draw signature (Signature
// Pad canvas)." Hand-rolled plain `<canvas>` rather than adding
// `signature_pad`/`react-signature-canvas` — this codebase has
// consistently preferred a small hand-rolled canvas component over a
// new dependency for exactly this class of problem (`PhotoCropModal`/
// `CoverCropModal` are the direct precedent this component mirrors —
// pointer events for mouse+touch+pen in one handler, no separate touch
// polyfill needed). See BLOCKERS.md #237.
const CANVAS_HEIGHT = 160;

export function SignaturePad({ onSave, isSaving }: { onSave: (dataUrl: string) => void; isSaving: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const [hasDrawn, setHasDrawn] = useState(false);

  const getContext = () => canvasRef.current?.getContext('2d') ?? null;

  const pointFromEvent = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    const ctx = getContext();
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const { x, y } = pointFromEvent(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = getContext();
    if (!ctx) return;
    const { x, y } = pointFromEvent(e);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineTo(x, y);
    ctx.stroke();
    if (!hasDrawn) setHasDrawn(true);
  };

  const onPointerUp = () => {
    drawingRef.current = false;
  };

  const onClear = () => {
    const canvas = canvasRef.current;
    const ctx = getContext();
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  };

  const onSaveClick = () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasDrawn) return;
    onSave(canvas.toDataURL('image/png'));
  };

  return (
    <div className="flex flex-col gap-2">
      <canvas
        ref={canvasRef}
        width={600}
        height={CANVAS_HEIGHT}
        className="w-full touch-none rounded-lg border border-dashed border-border bg-white"
        style={{ height: CANVAS_HEIGHT }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onClear} disabled={!hasDrawn} className="gap-1.5">
          <Eraser className="size-3.5" />
          Clear
        </Button>
        <Button type="button" size="sm" onClick={onSaveClick} disabled={!hasDrawn || isSaving} className="gap-1.5 bg-gold text-gold-foreground hover:bg-gold/85">
          {isSaving ? <Loader2 className="size-3.5 animate-spin" /> : null}
          {isSaving ? 'Saving...' : 'Save signature'}
        </Button>
      </div>
    </div>
  );
}

// Step 5's "Option 2: Upload signature image — Drag-drop area, image
// preview." A small, focused drag-drop widget (not a reuse of the
// document/logo upload widgets elsewhere in this file — those carry
// OCR/progress-bar plumbing this doesn't need for a small signature
// image), converting the file to a data URL client-side the same way
// `onSaveClick` above does for a drawn signature, so both paths hand
// the exact same `dataUrl` shape to the caller's `onSave`.
const ACCEPTED_TYPES = ['image/jpeg', 'image/png'] as const;
const MAX_BYTES = 2 * 1024 * 1024;

export function SignatureUploadArea({ onSave, isSaving }: { onSave: (dataUrl: string) => void; isSaving: boolean }) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFile = (file: File | null) => {
    setError(null);
    if (!file) return;
    if (!(ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
      setError('Signature image must be JPEG or PNG.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('Signature image must be 2MB or smaller.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPreviewUrl(reader.result as string);
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col gap-2">
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload signature image"
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFile(e.dataTransfer.files?.[0] ?? null);
        }}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed p-4 text-center outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${
          dragOver ? 'border-gold bg-gold/5' : 'border-border'
        }`}
        style={{ minHeight: CANVAS_HEIGHT }}
      >
        {previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- local data-URL preview before save
          <img src={previewUrl} alt="Signature preview" className="max-h-24 object-contain" />
        ) : (
          <>
            <UploadCloud className="size-6 text-text-secondary" strokeWidth={1.5} />
            <p className="text-xs text-text-secondary">Drag & drop or click — JPEG or PNG, max 2MB</p>
          </>
        )}
        <input ref={fileInputRef} type="file" accept={ACCEPTED_TYPES.join(',')} className="hidden" onChange={(e) => handleFile(e.target.files?.[0] ?? null)} />
      </div>
      {error && (
        <p role="alert" className="text-xs text-error">
          {error}
        </p>
      )}
      <Button type="button" size="sm" disabled={!previewUrl || isSaving} onClick={() => previewUrl && onSave(previewUrl)} className="w-fit gap-1.5 bg-gold text-gold-foreground hover:bg-gold/85">
        {isSaving ? <Loader2 className="size-3.5 animate-spin" /> : null}
        {isSaving ? 'Saving...' : 'Save signature'}
      </Button>
    </div>
  );
}
