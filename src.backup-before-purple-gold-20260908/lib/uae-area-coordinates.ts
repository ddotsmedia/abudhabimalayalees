import type { UAE_AREA_VALUES } from '@/server/db/schema/enums';

// Classifieds Phase 8.1 — map view. `classifieds` has no per-listing
// lat/lng column (no geocoded address anywhere in this schema, just the
// closed `uaeArea` enum), so pins are placed at each area's real-world
// centroid rather than requiring a new migration/geocoding API for this
// feature. See BLOCKERS.md.
export const UAE_AREA_COORDINATES: Record<(typeof UAE_AREA_VALUES)[number], { lat: number; lng: number }> = {
  'Abu Dhabi City': { lat: 24.4539, lng: 54.3773 },
  'Al Ain': { lat: 24.2075, lng: 55.7447 },
  'Al Dhafra': { lat: 23.6345, lng: 53.7051 },
  Musaffah: { lat: 24.3474, lng: 54.5062 },
  'Khalifa City': { lat: 24.4184, lng: 54.5972 },
  'Mohammed Bin Zayed City': { lat: 24.3288, lng: 54.5487 },
  Ruwais: { lat: 24.1102, lng: 52.7306 },
  // No fixed place — falls back to the Abu Dhabi City centroid, same as
  // every listing whose area genuinely is the capital.
  Other: { lat: 24.4539, lng: 54.3773 },
};

// A real per-listing address doesn't exist to geocode, and every listing
// in the same area sharing one exact point would make individual pins
// impossible to separate even at max zoom — so each listing gets a small,
// deterministic (same id -> same offset every render) jitter around its
// area's centroid instead of a random one. ~0.01deg is roughly 1km at UAE
// latitudes, kept well inside the area itself.
const JITTER_DEGREES = 0.012;

function hashToUnitRange(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  return (hash % 10000) / 10000;
}

export function getListingCoordinates(uaeArea: (typeof UAE_AREA_VALUES)[number], listingId: string) {
  const center = UAE_AREA_COORDINATES[uaeArea];
  const angleUnit = hashToUnitRange(`${listingId}:angle`);
  const radiusUnit = hashToUnitRange(`${listingId}:radius`);
  const angle = angleUnit * 2 * Math.PI;
  const radius = radiusUnit * JITTER_DEGREES;
  return {
    latitude: center.lat + radius * Math.sin(angle),
    longitude: center.lng + radius * Math.cos(angle),
  };
}
