'use client';

import { useEffect } from 'react';
import { IMAGE_TARGET_BYTES, shrinkImage } from '@/lib/shrink-image';

const ready = new WeakSet<Event>();

/**
 * One place for every upload box on the site: when a large picture is chosen, it is shrunk first and the
 * form then receives the smaller file. A box that needs more pixels sets `data-max-side`.
 */
export function AutoShrinkUploads() {
  useEffect(() => {
    const onChange = (event: Event) => {
      const input = event.target;
      if (ready.has(event) || !(input instanceof HTMLInputElement) || input.type !== 'file') return;
      const files = Array.from(input.files ?? []);
      if (!files.some((f) => f.type.startsWith('image/') && f.size > IMAGE_TARGET_BYTES)) return;
      event.stopImmediatePropagation();
      const maxSide = Number(input.dataset.maxSide) || undefined;
      void Promise.all(files.map((f) => shrinkImage(f, maxSide))).then((smaller) => {
        const transfer = new DataTransfer();
        smaller.forEach((f) => transfer.items.add(f));
        input.files = transfer.files;
        const again = new Event('change', { bubbles: true });
        ready.add(again);
        input.dispatchEvent(again);
      });
    };
    window.addEventListener('change', onChange, true);
    return () => window.removeEventListener('change', onChange, true);
  }, []);
  return null;
}
