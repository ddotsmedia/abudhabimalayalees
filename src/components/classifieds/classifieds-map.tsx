'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Loader2, MapPin, ImageOff, X, Tag, BadgeCheck } from 'lucide-react';
import type { Map as MapboxMap, GeoJSONSource } from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { trpc } from '@/lib/trpc/client';
import { CLASSIFIED_CATEGORY_LABELS, formatPrice } from '@/components/classifieds/classified-constants';
import type { CLASSIFIED_CATEGORY_VALUES, CLASSIFIED_CONDITION_VALUES } from '@/server/db/schema/enums';
import type { UAE_AREA_VALUES } from '@/server/db/schema/enums';

export type ClassifiedsMapFilters = {
  search?: string;
  category?: (typeof CLASSIFIED_CATEGORY_VALUES)[number];
  uaeArea?: (typeof UAE_AREA_VALUES)[number];
  condition?: (typeof CLASSIFIED_CONDITION_VALUES)[number];
  priceMin?: number;
  priceMax?: number;
  minRating4Plus?: boolean;
  verifiedOnly?: boolean;
};

type MapListing = {
  id: string;
  title: string;
  category: string;
  price: number | null;
  uaeArea: string;
  photoUrls: string[] | null;
  photoAltTexts?: string[] | null;
  posterIsVerified: boolean | null;
  latitude: number;
  longitude: number;
};

// Task 1's own literal wording — Mapbox's free tier (50k loads/month) is
// the option that ships without asking the user for a Google Cloud
// billing account first. Left unset until the user provisions a real
// token (a public "pk." style token, same posture as GOOGLE_PLACES_API_KEY
// / NEXT_PUBLIC_HCAPTCHA_SITE_KEY elsewhere in this app) — the map
// degrades to the list-view fallback below rather than rendering broken.
// See BLOCKERS.md.
const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

// Centered on the UAE as a whole (task 2's own wording), not any single
// emirate.
const UAE_CENTER: [number, number] = [54.3773, 24.28];
const UAE_DEFAULT_ZOOM = 6.6;

function ListingThumbnail({ url, title }: { url: string | null; title: string }) {
  if (!url) {
    return (
      <div className="flex size-16 shrink-0 items-center justify-center rounded-md bg-muted text-text-secondary">
        <ImageOff className="size-5" strokeWidth={1.5} />
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element -- local-storage upload, no configured image domain to optimize against
  return <img src={url} alt={title} className="size-16 shrink-0 rounded-md object-cover" />;
}

function ListingPreviewCard({ item, onClose }: { item: MapListing; onClose: () => void }) {
  const price = formatPrice(item.price);
  return (
    <div className="absolute inset-x-3 bottom-3 z-10 flex gap-3 rounded-lg border border-border bg-card p-3 shadow-lg sm:right-auto sm:left-3 sm:w-80">
      <ListingThumbnail url={item.photoUrls?.[0] ?? null} title={item.photoAltTexts?.[0] || item.title} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <span className="flex w-fit items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs text-text-secondary">
            <Tag className="size-3" />
            {CLASSIFIED_CATEGORY_LABELS[item.category] ?? item.category}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="-mt-1 -mr-1 flex size-6 shrink-0 items-center justify-center rounded-full text-text-secondary hover:bg-muted"
          >
            <X className="size-3.5" />
          </button>
        </div>
        <p className="truncate font-heading text-sm font-semibold text-foreground">{item.title}</p>
        {item.posterIsVerified && (
          <span className="flex w-fit items-center gap-1 text-xs font-medium text-gold-text">
            <BadgeCheck className="size-3.5" />
            Verified Seller
          </span>
        )}
        {price && <p className="text-sm font-medium text-gold-text">{price}</p>}
        <Link href={`/classifieds/${item.id}`} className="inline-flex min-h-11 items-center mt-1 text-sm font-medium text-gold-text underline underline-offset-2">
          View full listing
        </Link>
      </div>
    </div>
  );
}

function toFeatureCollection(items: MapListing[]) {
  return {
    type: 'FeatureCollection' as const,
    features: items.map((item) => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [item.longitude, item.latitude] },
      properties: { id: item.id },
    })),
  };
}

// Fallback used both when NEXT_PUBLIC_MAPBOX_TOKEN is unset and if the
// map's own script/style fails to load (task 1's "graceful fallback to
// list view if API unavailable") — reuses the exact same
// `getMapListings` data as the map itself, just rendered as cards
// instead of pins, so the two views can never disagree on which
// listings show up.
function MapFallbackList({ items, isLoading }: { items: MapListing[] | undefined; isLoading: boolean }) {
  return (
    <div>
      <p className="mb-4 rounded-md border border-border bg-muted px-3 py-2 text-sm text-text-secondary">
        Map view isn&apos;t configured yet — showing matching listings as a list instead.
      </p>
      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-56 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      ) : !items || items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-20 text-center">
          <MapPin className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">No listings match your search.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {items.map((item) => (
            <Link key={item.id} href={`/classifieds/${item.id}`} className="flex flex-col gap-1.5 rounded-lg border border-border bg-card p-2">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-md bg-muted">
                {item.photoUrls?.[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element -- local-storage upload, no configured image domain to optimize against
                  <img src={item.photoUrls[0]} alt={item.photoAltTexts?.[0] || item.title} loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-text-secondary">
                    <ImageOff className="size-8" strokeWidth={1.5} />
                  </div>
                )}
              </div>
              <p className="truncate text-sm font-semibold text-foreground">{item.title}</p>
              {formatPrice(item.price) && <p className="text-sm font-medium text-gold-text">{formatPrice(item.price)}</p>}
              <span className="flex items-center gap-1 text-xs text-text-secondary">
                <MapPin className="size-3.5" />
                {item.uaeArea}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function ClassifiedsMap({ filters }: { filters: ClassifiedsMapFilters }) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapboxMap | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const [selected, setSelected] = useState<MapListing | null>(null);

  const { data, isLoading } = trpc.classifieds.getMapListings.useQuery(filters);

  // Kept in sync with `data` on every render so the click handler below
  // (attached once, inside the map's `load` callback) always resolves
  // against the current listing set instead of a stale first-load
  // snapshot.
  const latestItemsRef = useRef<MapListing[]>([]);
  useEffect(() => {
    latestItemsRef.current = data ?? [];
  }, [data]);

  useEffect(() => {
    if (!MAPBOX_TOKEN || !mapContainerRef.current || mapRef.current) return;
    let cancelled = false;

    (async () => {
      try {
        const mapboxgl = (await import('mapbox-gl')).default;
        if (cancelled || !mapContainerRef.current) return;

        mapboxgl.accessToken = MAPBOX_TOKEN;
        const map = new mapboxgl.Map({
          container: mapContainerRef.current,
          style: 'mapbox://styles/mapbox/streets-v12',
          center: UAE_CENTER,
          zoom: UAE_DEFAULT_ZOOM,
        });
        mapRef.current = map;
        map.addControl(new mapboxgl.NavigationControl(), 'top-right');

        map.on('error', () => setMapFailed(true));

        map.on('load', () => {
          if (cancelled) return;
          map.addSource('classifieds', {
            type: 'geojson',
            data: toFeatureCollection([]),
            cluster: true,
            clusterMaxZoom: 13,
            clusterRadius: 50,
          });

          map.addLayer({
            id: 'clusters',
            type: 'circle',
            source: 'classifieds',
            filter: ['has', 'point_count'],
            paint: {
              'circle-color': '#0066CC',
              'circle-radius': ['step', ['get', 'point_count'], 16, 10, 20, 30, 26],
              'circle-stroke-width': 2,
              'circle-stroke-color': '#FFFFFF',
            },
          });
          map.addLayer({
            id: 'cluster-count',
            type: 'symbol',
            source: 'classifieds',
            filter: ['has', 'point_count'],
            layout: {
              'text-field': ['get', 'point_count_abbreviated'],
              'text-size': 13,
              'text-font': ['DIN Pro Medium', 'Arial Unicode MS Bold'],
            },
            paint: { 'text-color': '#1E1E1E' },
          });
          map.addLayer({
            id: 'unclustered-point',
            type: 'circle',
            source: 'classifieds',
            filter: ['!', ['has', 'point_count']],
            paint: {
              'circle-color': '#1E1E1E',
              'circle-radius': 8,
              'circle-stroke-width': 2,
              'circle-stroke-color': '#FFFFFF',
            },
          });

          map.on('click', 'clusters', (e) => {
            const features = map.queryRenderedFeatures(e.point, { layers: ['clusters'] });
            const clusterId = features[0]?.properties?.cluster_id;
            const source = map.getSource('classifieds') as GeoJSONSource | undefined;
            if (clusterId == null || !source) return;
            source.getClusterExpansionZoom(clusterId, (err, zoom) => {
              if (err || zoom == null) return;
              const geometry = features[0].geometry;
              if (geometry.type !== 'Point') return;
              map.easeTo({ center: geometry.coordinates as [number, number], zoom });
            });
          });

          map.on('click', 'unclustered-point', (e) => {
            const feature = e.features?.[0];
            const id = feature?.properties?.id;
            if (!id) return;
            // Looked up from the live query cache (via a ref, kept fresh
            // below) rather than baked into the click closure, since this
            // handler is only ever attached once.
            const item = latestItemsRef.current.find((i) => i.id === id);
            if (item) setSelected(item);
          });

          for (const layer of ['clusters', 'unclustered-point']) {
            map.on('mouseenter', layer, () => {
              map.getCanvas().style.cursor = 'pointer';
            });
            map.on('mouseleave', layer, () => {
              map.getCanvas().style.cursor = '';
            });
          }

          setMapReady(true);
        });
      } catch {
        setMapFailed(true);
      }
    })();

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!mapReady || !mapRef.current || !data) return;
    const source = mapRef.current.getSource('classifieds') as GeoJSONSource | undefined;
    source?.setData(toFeatureCollection(data));
    setSelected((current) => (current && data.some((item) => item.id === current.id) ? current : null));
  }, [mapReady, data]);

  if (!MAPBOX_TOKEN || mapFailed) {
    return <MapFallbackList items={data} isLoading={isLoading} />;
  }

  return (
    <div className="relative h-[70vh] min-h-[420px] w-full overflow-hidden rounded-lg border border-border sm:h-[60vh]">
      <div ref={mapContainerRef} className="h-full w-full" />
      {(isLoading || !mapReady) && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/60">
          <Loader2 className="size-6 animate-spin text-gold-text" />
        </div>
      )}
      {selected && <ListingPreviewCard item={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
