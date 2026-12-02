// Global Coordinate & Data Validation Utilities

export function isValidLatitude(lat: number): boolean {
  return typeof lat === 'number' && Number.isFinite(lat) && lat >= -90 && lat <= 90;
}

export function isValidLongitude(lng: number): boolean {
  return typeof lng === 'number' && Number.isFinite(lng) && lng >= -180 && lng <= 180;
}

export function isValidCoordinate(lat: number, lng: number): boolean {
  return isValidLatitude(lat) && isValidLongitude(lng);
}

/**
 * Normalizes longitude into [-180, 180] when user pans across the antimeridian on Leaflet world maps.
 */
export function normalizeLongitude(lng: number): number {
  if (!Number.isFinite(lng)) return 0;
  let norm = ((lng + 180) % 360 + 360) % 360 - 180;
  if (norm === -180 && lng > 0) norm = 180;
  return Number(norm.toFixed(5));
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

export function safeRound(value: number | null | undefined, decimals: number = 1): number | null {
  if (value === null || value === undefined || !Number.isFinite(value)) return null;
  return Number(value.toFixed(decimals));
}

export function formatCoordinateDisplay(lat: number, lng: number): string {
  const latDir = lat >= 0 ? '°N' : '°S';
  const lngDir = lng >= 0 ? '°E' : '°W';
  return `${Math.abs(lat).toFixed(4)}${latDir}, ${Math.abs(lng).toFixed(4)}${lngDir}`;
}
