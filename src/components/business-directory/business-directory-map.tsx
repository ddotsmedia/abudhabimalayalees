'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { BadgeCheck, Loader2, MapPin, Store, X } from 'lucide-react';
import type { Map as MapboxMap, GeoJSONSource } from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { trpc } from '@/lib/trpc/client';
import { CATEGORY_LABELS } from '@/components/business-directory/business-card';
import { TEAL } from '@/components/business-directory/advanced-business-card';
import type { UAE_EMIRATE_VALUES, SUPPLIER_TYPE_VALUES, BUSINESS_CATEGORY_VALUES } from '@/server/db/schema/enums';
import type { Amenity } from '@/lib/business-amenities';

export type BusinessMapFilters = {
  searchQuery?: string;
  categorySlugs?: string[];
  emirate?: (typeof UAE_EMIRATE_VALUES)[number];
  supplierTypes?: (typeof SUPPLIER_TYPE_VALUES)[number][];
  category?: (typeof BUSINESS_CATEGORY_VALUES)[number];
  minRating?: 4.5 | 4.0 | 3.5;
  priceRange?: string;
  amenities?: Amenity[];
  openNow?: boolean;
  verifiedOnly?: boolean;
  radiusKm?: 5 | 10 | 20;
  lat?: number;
  lng?: number;
};

type MapBusiness = {
  id: string;
  name: string;
  logoUrl: string | null;
  category: string;
  area: string | null;
  emirate: string;
  isFeatured: boolean;
  verificationLevel: string;
  // Nullable at the type level since `businesses.latitude`/`longitude`
  // are nullable columns -- `getMapListings`'s own `isNotNull` filter
  // guarantees non-null at runtime for every row this query actually
  // returns, but drizzle's row type can't reflect a WHERE-clause
  // guarantee, so `toFeatureCollection` below asserts it at the one call
  // site instead of loosening every other read of these fields.
  latitude: number | null;
  longitude: number | null;
  avgRating: number | null;
};

// Same "Mapbox free tier, degrade to list if unset/failed" posture as
// classifieds-map.tsx's own MAPBOX_TOKEN comment -- mapbox-gl is already
// installed (confirmed via package.json before this phase started), the
// only thing genuinely missing is a real token. See BLOCKERS.md.
const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
const UAE_CENTER: [number, number] = [54.3773, 24.28];
const UAE_DEFAULT_ZOOM = 6.6;

function toFeatureCollection(items: MapBusiness[]) {
  return {
    type: 'FeatureCollection' as const,
    features: items.map((item) => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [item.longitude!, item.latitude!] },
      properties: { id: item.id },
    })),
  };
}

function BusinessPreviewCard({ item, onClose }: { item: MapBusiness; onClose: () => void }) {
  return (
    <div className="absolute inset-x-3 bottom-3 z-10 flex gap-3 rounded-lg border border-border bg-card p-3 shadow-lg sm:right-auto sm:left-3 sm:w-80">
      <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full" style={{ backgroundColor: `${TEAL}1A`, color: TEAL }}>
        {item.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- local-storage upload, no configured image domain to optimize against
          <img src={item.logoUrl} alt={`${item.name} - Logo`} className="size-full object-cover" />
        ) : (
          <Store className="size-6" strokeWidth={1.5} />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <span className="w-fit rounded-full bg-muted px-2 py-0.5 text-xs text-text-secondary">{CATEGORY_LABELS[item.category] ?? item.category}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="-mt-1 -mr-1 flex size-6 shrink-0 items-center justify-center rounded-full text-text-secondary hover:bg-muted"
          >
            <X className="size-3.5" />
          </button>
        </div>
        <p className="truncate font-heading text-sm font-semibold text-foreground">{item.name}</p>
        {item.verificationLevel !== 'unverified' && (
          <span className="flex items-center gap-1 text-xs font-medium" style={{ color: TEAL }}>
            <BadgeCheck className="size-3.5" />
            Verified
          </span>
        )}
        {item.area && (
          <span className="flex items-center gap-1 text-xs text-text-secondary">
            <MapPin className="size-3.5" />
            {item.area}, {item.emirate}
          </span>
        )}
        <Link href={`/business-directory/${item.id}`} className="mt-1 text-sm font-medium underline underline-offset-2" style={{ color: TEAL }}>
          View business
        </Link>
      </div>
    </div>
  );
}

// Fallback used both when NEXT_PUBLIC_MAPBOX_TOKEN is unset and if the
// map's own script/style fails to load -- same "list of the exact same
// query's results, never a second, disagreeing dataset" posture as
// classifieds-map.tsx's own MapFallbackList.
function MapFallbackList({ items, isLoading }: { items: MapBusiness[] | undefined; isLoading: boolean }) {
  return (
    <div>
      <p className="mb-4 rounded-md border border-border bg-muted px-3 py-2 text-sm text-text-secondary">
        Map view isn&apos;t configured yet — showing matching businesses as a list instead.
      </p>
      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-40 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      ) : !items || items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-20 text-center">
          <MapPin className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">No businesses have a location on file for this search.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {items.map((item) => (
            <Link key={item.id} href={`/business-directory/${item.id}`} className="flex flex-col gap-1.5 rounded-lg border border-border bg-card p-3">
              <p className="truncate text-sm font-semibold text-foreground">{item.name}</p>
              <span className="text-xs text-text-secondary">{CATEGORY_LABELS[item.category] ?? item.category}</span>
              {item.area && (
                <span className="flex items-center gap-1 text-xs text-text-secondary">
                  <MapPin className="size-3.5" />
                  {item.area}
                </span>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

// Advanced Business Directory Listing Page -- task's own "Real-time map
// integration... clustering for dense areas." Same clustering/marker
// structure as classifieds-map.tsx, teal-toned per this page's own
// scoped color choice, backed by `search.getMapListings` (real
// `businesses.latitude`/`longitude`, not a per-area centroid the way
// classifieds' own map has to fake it -- see that procedure's own
// comment). Heat map and radius-draw are deliberately NOT built here
// (approved scope-down, see BLOCKERS.md) -- clustering + click-to-preview
// is the full map feature for this phase.
export function BusinessDirectoryMap({ filters }: { filters: BusinessMapFilters }) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapboxMap | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const [selected, setSelected] = useState<MapBusiness | null>(null);

  const { data, isLoading } = trpc.search.getMapListings.useQuery(filters);

  const latestItemsRef = useRef<MapBusiness[]>([]);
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
          map.addSource('directory-businesses', {
            type: 'geojson',
            data: toFeatureCollection([]),
            cluster: true,
            clusterMaxZoom: 13,
            clusterRadius: 50,
          });

          map.addLayer({
            id: 'business-clusters',
            type: 'circle',
            source: 'directory-businesses',
            filter: ['has', 'point_count'],
            paint: {
              'circle-color': TEAL,
              'circle-radius': ['step', ['get', 'point_count'], 16, 10, 20, 30, 26],
              'circle-stroke-width': 2,
              'circle-stroke-color': '#FFFFFF',
            },
          });
          map.addLayer({
            id: 'business-cluster-count',
            type: 'symbol',
            source: 'directory-businesses',
            filter: ['has', 'point_count'],
            layout: {
              'text-field': ['get', 'point_count_abbreviated'],
              'text-size': 13,
              'text-font': ['DIN Pro Medium', 'Arial Unicode MS Bold'],
            },
            paint: { 'text-color': '#FFFFFF' },
          });
          map.addLayer({
            id: 'business-unclustered-point',
            type: 'circle',
            source: 'directory-businesses',
            filter: ['!', ['has', 'point_count']],
            paint: {
              'circle-color': '#1E1E1E',
              'circle-radius': 8,
              'circle-stroke-width': 2,
              'circle-stroke-color': TEAL,
            },
          });

          map.on('click', 'business-clusters', (e) => {
            const features = map.queryRenderedFeatures(e.point, { layers: ['business-clusters'] });
            const clusterId = features[0]?.properties?.cluster_id;
            const source = map.getSource('directory-businesses') as GeoJSONSource | undefined;
            if (clusterId == null || !source) return;
            source.getClusterExpansionZoom(clusterId, (err, zoom) => {
              if (err || zoom == null) return;
              const geometry = features[0].geometry;
              if (geometry.type !== 'Point') return;
              map.easeTo({ center: geometry.coordinates as [number, number], zoom });
            });
          });

          map.on('click', 'business-unclustered-point', (e) => {
            const feature = e.features?.[0];
            const id = feature?.properties?.id;
            if (!id) return;
            const item = latestItemsRef.current.find((i) => i.id === id);
            if (item) setSelected(item);
          });

          for (const layer of ['business-clusters', 'business-unclustered-point']) {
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
    const source = mapRef.current.getSource('directory-businesses') as GeoJSONSource | undefined;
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
          <Loader2 className="size-6 animate-spin" style={{ color: TEAL }} />
        </div>
      )}
      {selected && <BusinessPreviewCard item={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
