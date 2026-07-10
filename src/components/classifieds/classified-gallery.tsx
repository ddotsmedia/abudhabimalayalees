'use client';

import { useState } from 'react';
import { ImageOff } from 'lucide-react';

export function ClassifiedGallery({ photoUrls, title }: { photoUrls: string[]; title: string }) {
  const [selected, setSelected] = useState(0);

  if (photoUrls.length === 0) {
    return (
      <div className="flex aspect-[4/3] w-full items-center justify-center rounded-lg bg-muted text-text-secondary">
        <ImageOff className="size-10" strokeWidth={1.5} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-muted">
        {/* eslint-disable-next-line @next/next/no-img-element -- local-storage upload, no configured image domain to optimize against */}
        <img src={photoUrls[selected]} alt={title} className="h-full w-full object-cover" />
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
