// Server and column limit for both location fields.
export const LOCATION_MAX = 120;

/** "Town, District", or just "District". The town is shortened if needed so the district always fits. */
export function formatKeralaLocation(town: string, district: string): string {
  const room = LOCATION_MAX - district.length - 2;
  const trimmed = town.trim().slice(0, room).trim();
  return trimmed ? `${trimmed}, ${district}` : district;
}
