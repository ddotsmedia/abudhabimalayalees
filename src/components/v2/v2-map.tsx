'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import 'mapbox-gl/dist/mapbox-gl.css';

export type Pin = { id: string; name: string; latitude: number; longitude: number; href?: string };
const TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

export function V2Map({ pins }: { pins: Pin[] }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [failed, setFailed] = useState(!TOKEN);

  useEffect(() => {
    if (!TOKEN || !ref.current || pins.length === 0) return;
    let cancelled = false;
    let remove: (() => void) | undefined;
    (async () => {
      try {
        const mapboxgl = (await import('mapbox-gl')).default;
        if (cancelled || !ref.current) return;
        mapboxgl.accessToken = TOKEN;
        const map = new mapboxgl.Map({ container: ref.current, style: 'mapbox://styles/mapbox/streets-v12', center: [pins[0].longitude, pins[0].latitude], zoom: 10 });
        map.on('error', () => setFailed(true));
        map.addControl(new mapboxgl.NavigationControl(), 'top-right');
        const bounds = new mapboxgl.LngLatBounds();
        pins.forEach((p) => {
          const el = document.createElement('a');
          el.href = p.href ?? `/business-directory/${p.id}`;
          el.setAttribute('aria-label', p.name);
          el.style.cssText = 'width:22px;height:22px;border-radius:50%;background:#1F4FD8;border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35);display:block';
          new mapboxgl.Marker(el).setLngLat([p.longitude, p.latitude]).addTo(map);
          bounds.extend([p.longitude, p.latitude]);
        });
        if (pins.length > 1) map.fitBounds(bounds, { padding: 60, maxZoom: 14 });
        remove = () => map.remove();
      } catch {
        setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
      remove?.();
    };
  }, [pins]);

  if (failed) {
    return (
      <ul className="v2-card divide-y divide-v2-line">
        {pins.map((p) => (
          <li key={p.id}><Link href={p.href ?? `/business-directory/${p.id}`} className="flex min-h-11 items-center px-4 text-sm font-semibold text-v2-brand">{p.name}</Link></li>
        ))}
      </ul>
    );
  }
  return <div ref={ref} role="img" aria-label="Map of results" className="h-[480px] w-full overflow-hidden rounded-2xl border border-v2-line" />;
}
