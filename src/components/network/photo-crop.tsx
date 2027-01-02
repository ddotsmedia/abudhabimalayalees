'use client';

import { useEffect, useRef, useState } from 'react';

const SIZE = 400;

/** Choose a photo, then zoom and move it inside a square. Gives back the square as base64, or null to remove. */
export function PhotoCrop({ current, onChange }: { current: string | null; onChange: (data: string | null | undefined) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [removed, setRemoved] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [x, setX] = useState(50);
  const [y, setY] = useState(50);
  const [error, setError] = useState('');

  useEffect(() => {
    const g = canvas.current?.getContext('2d');
    if (!img || !g) return;
    const side = Math.min(img.width, img.height) / zoom;
    g.fillStyle = '#fff'; g.fillRect(0, 0, SIZE, SIZE);
    g.drawImage(img, ((img.width - side) * x) / 100, ((img.height - side) * y) / 100, side, side, 0, 0, SIZE, SIZE);
    onChange(canvas.current!.toDataURL('image/jpeg', 0.85).split(',')[1]);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- redraw only when the picture or the crop changes
  }, [img, zoom, x, y]);

  const choose = (file: File | undefined) => {
    if (!file) return;
    setError('');
    const i = new Image();
    i.onload = () => { setImg(i); setRemoved(false); setZoom(1); setX(50); setY(50); URL.revokeObjectURL(i.src); };
    i.onerror = () => setError('This file is not a photo. Please choose another.');
    i.src = URL.createObjectURL(file);
  };
  const slider = (label: string, value: number, set: (n: number) => void, min: number, max: number, step: number) => (
    <label className="block text-sm font-medium">{label}<input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} className="h-11 w-full accent-[#0f766e]" /></label>
  );
  return (
    <fieldset className="rounded-xl border border-[#cbd5e1] p-3">
      <legend className="px-1 font-semibold">Profile photo</legend>
      <div className="flex flex-wrap items-center gap-4">
        <canvas ref={canvas} width={SIZE} height={SIZE} aria-label="Photo preview" className={img ? 'size-32 rounded-full border border-[#cbd5e1]' : 'hidden'} />
        {!img && current && !removed && (
          // eslint-disable-next-line @next/next/no-img-element -- members-only photo
          <img src={current} alt="Your photo" referrerPolicy="no-referrer" className="size-32 rounded-full object-cover" />
        )}
        <label className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-[#cbd5e1] px-4 font-semibold focus-within:ring-2 focus-within:ring-[#0f766e]">
          Choose photo
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => choose(e.target.files?.[0])} className="sr-only" />
        </label>
        {(img || (current?.startsWith('/api/') && !removed)) && <button type="button" onClick={() => { setImg(null); setRemoved(true); onChange(null); }} className="min-h-11 text-sm underline">Remove photo</button>}
      </div>
      {img && <div className="mt-2">{slider('Zoom', zoom, setZoom, 1, 3, 0.05)}{slider('Move left or right', x, setX, 0, 100, 1)}{slider('Move up or down', y, setY, 0, 100, 1)}</div>}
      <p className="mt-2 text-sm text-[#475569]">An admin checks the photo before members see it.</p>
      {error && <p role="alert" className="text-sm font-semibold text-[#a11d1d]">{error}</p>}
    </fieldset>
  );
}
