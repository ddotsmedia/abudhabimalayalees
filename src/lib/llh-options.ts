// Choices for the LLH Privilege Card form. Values are stored as plain text in the existing
// uae_location / kerala_location columns, so changing these lists needs no migration.
export const OTHER_AREA = 'Other';

export const LLH_AREAS = [
  'Abu Dhabi City',
  'Musaffah',
  'MBZ City',
  'Khalifa City',
  'Shakhbout City',
  'Baniyas',
  'Al Ain',
  OTHER_AREA,
] as const;

export const KERALA_DISTRICTS = [
  'Alappuzha',
  'Ernakulam',
  'Idukki',
  'Kannur',
  'Kasaragod',
  'Kollam',
  'Kottayam',
  'Kozhikode',
  'Malappuram',
  'Palakkad',
  'Pathanamthitta',
  'Thiruvananthapuram',
  'Thrissur',
  'Wayanad',
] as const;

// Server and column limit for both location fields.
export const LOCATION_MAX = 120;

/** "Town, District", or just "District". The town is shortened if needed so the district always fits. */
export function formatKeralaLocation(town: string, district: string): string {
  const room = LOCATION_MAX - district.length - 2;
  const trimmed = town.trim().slice(0, room).trim();
  return trimmed ? `${trimmed}, ${district}` : district;
}
