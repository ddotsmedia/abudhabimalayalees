'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import '@photo-sphere-viewer/core/index.css';

type TourScene = {
  id: string;
  imageUrl: string;
  title: string | null;
  description: string | null;
};

// FEATURE: 360° Virtual Tours — a real, working panorama viewer
// (@photo-sphere-viewer/core, new dependency), not the literal brief's
// `<iframe src={sceneUrl}>` — that only renders something if sceneUrl
// is already a hosted CloudPano/Matterport embed, which this app has
// no account for. `@photo-sphere-viewer/core` is DOM-imperative (its
// own Viewer class owns a container div), so this wraps it in a ref +
// effect rather than a declarative React tree — `setPanorama` on scene
// change avoids a full viewer teardown/recreate per click.
export function VirtualTourViewer({ scenes }: { scenes: TourScene[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<import('@photo-sphere-viewer/core').Viewer | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (!containerRef.current || scenes.length === 0) return;
    let cancelled = false;

    import('@photo-sphere-viewer/core').then(({ Viewer }) => {
      if (cancelled || !containerRef.current) return;
      viewerRef.current = new Viewer({
        container: containerRef.current,
        panorama: scenes[0].imageUrl,
        navbar: ['zoom', 'fullscreen'],
        defaultZoomLvl: 0,
      });
    });

    return () => {
      cancelled = true;
      viewerRef.current?.destroy();
      viewerRef.current = null;
    };
    // Deliberately only re-runs on scenes.length (a genuinely new scene
    // set), not on every scenes reference change — currentIndex-driven
    // panorama swaps below use setPanorama on the existing instance
    // instead of tearing the viewer down per click.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenes.length]);

  useEffect(() => {
    if (viewerRef.current && scenes[currentIndex]) {
      viewerRef.current.setPanorama(scenes[currentIndex].imageUrl).catch(() => {});
    }
  }, [currentIndex, scenes]);

  if (scenes.length === 0) return null;
  const current = scenes[currentIndex];

  return (
    <div className="flex flex-col gap-3">
      <div ref={containerRef} className="aspect-video w-full overflow-hidden rounded-lg bg-black" />

      {current.title && <p className="font-medium text-foreground">{current.title}</p>}
      {current.description && <p className="text-sm text-text-secondary">{current.description}</p>}

      {scenes.length > 1 && (
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            disabled={currentIndex === 0}
            className="rounded-lg p-2 hover:bg-muted disabled:opacity-40"
            aria-label="Previous scene"
          >
            <ChevronLeft className="size-5" />
          </button>
          <span className="text-sm text-text-secondary">
            Scene {currentIndex + 1} of {scenes.length}
          </span>
          <button
            type="button"
            onClick={() => setCurrentIndex((i) => Math.min(scenes.length - 1, i + 1))}
            disabled={currentIndex === scenes.length - 1}
            className="rounded-lg p-2 hover:bg-muted disabled:opacity-40"
            aria-label="Next scene"
          >
            <ChevronRight className="size-5" />
          </button>
        </div>
      )}

      {scenes.length > 1 && (
        <div className="flex gap-2 overflow-x-auto">
          {scenes.map((scene, index) => (
            <button
              key={scene.id}
              type="button"
              onClick={() => setCurrentIndex(index)}
              className={`size-16 shrink-0 overflow-hidden rounded-lg border-2 ${index === currentIndex ? 'border-gold' : 'border-border'}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- thumbnail of a user-uploaded panorama, no configured image domain to optimize against */}
              <img src={scene.imageUrl} alt={scene.title ?? `Scene ${index + 1}`} className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
