'use client';

import { useEffect, useRef } from 'react';
import 'mapbox-gl/dist/mapbox-gl.css';
import { TEAL } from '@/components/business-directory/advanced-business-card';

// Business Registration Steps 3-4 — Step 3's "Map preview (Mapbox): show
// pin as user types." Deliberately a small standalone component rather
// than reusing `business-directory-map.tsx` directly — that component
// owns a whole filter/search UI and fetches its own listings via tRPC;
// this only ever needs to plot the pins its caller already has (the
// business's own headquarters + branch locations) as the owner edits
// them. Same "unset token -> plain fallback message, not an error"
// contract as that component, reusing its exact env var.
const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

export type MapPin = { id: string; label: string; latitude: number; longitude: number };

export function LocationMapPreview({ pins }: { pins: MapPin[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import('mapbox-gl').Map | null>(null);
  const markersRef = useRef<import('mapbox-gl').Marker[]>([]);

  useEffect(() => {
    if (!MAPBOX_TOKEN || !containerRef.current) return;
    let cancelled = false;

    (async () => {
      const mapboxgl = (await import('mapbox-gl')).default;
      if (cancelled || !containerRef.current) return;
      mapboxgl.accessToken = MAPBOX_TOKEN;

      const first = pins[0];
      mapRef.current = new mapboxgl.Map({
        container: containerRef.current,
        style: 'mapbox://styles/mapbox/light-v11',
        center: first ? [first.longitude, first.latitude] : [54.3773, 24.4539],
        zoom: first ? 12 : 9,
      });
      mapRef.current.addControl(new mapboxgl.NavigationControl(), 'top-right');
    })();

    return () => {
      cancelled = true;
      markersRef.current.forEach((m) => m.remove());
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- map is created once; pins are synced by the effect below
  }, []);

  useEffect(() => {
    if (!MAPBOX_TOKEN || !mapRef.current) return;
    let cancelled = false;

    (async () => {
      const mapboxgl = (await import('mapbox-gl')).default;
      if (cancelled || !mapRef.current) return;
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = pins.map((pin) => {
        const el = document.createElement('div');
        el.style.width = '14px';
        el.style.height = '14px';
        el.style.borderRadius = '9999px';
        el.style.background = TEAL;
        el.style.border = '2px solid white';
        el.style.boxShadow = '0 1px 3px rgba(0,0,0,0.4)';
        return new mapboxgl.Marker({ element: el }).setLngLat([pin.longitude, pin.latitude]).setPopup(new mapboxgl.Popup({ offset: 12 }).setText(pin.label)).addTo(mapRef.current!);
      });

      if (pins.length > 0) {
        const bounds = new mapboxgl.LngLatBounds();
        pins.forEach((p) => bounds.extend([p.longitude, p.latitude]));
        mapRef.current.fitBounds(bounds, { padding: 60, maxZoom: 14, duration: 0 });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [pins]);

  if (!MAPBOX_TOKEN) {
    return (
      <div className="flex h-40 items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 text-center text-sm text-text-secondary">
        Map preview isn&apos;t configured yet — locations are still saved with their coordinates.
      </div>
    );
  }

  return <div ref={containerRef} className="h-40 w-full overflow-hidden rounded-lg border border-border" />;
}
