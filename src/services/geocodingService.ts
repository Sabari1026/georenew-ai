// Geocoding Service: Nominatim with India restriction, debouncing, & local 200-site fallback
import { siteAssessmentsData } from '../data/siteAssessmentsData';
import { isWithinIndiaBounds } from '../data/assessmentEngine';

export interface GeocodeResult {
  displayName: string;
  name: string;
  state?: string;
  district?: string;
  latitude: number;
  longitude: number;
  source: 'Nominatim Live' | 'Local Index' | 'Coordinate Input';
}

// In-memory geocode cache
const geocodeCache = new Map<string, GeocodeResult[]>();
let lastRequestTime = 0;
const NOMINATIM_MIN_INTERVAL_MS = 1100; // Respect 1 req/sec policy

/**
 * Parses user input to see if it's already a latitude/longitude pair
 */
export function parseCoordinates(query: string): { lat: number; lng: number } | null {
  const trimmed = query.trim();
  // Match patterns like "12.9716, 77.5946" or "12.9716 77.5946" or "12.9716° N, 77.5946° E"
  const regex = /^(-?\d+(?:\.\d+)?)[,\s]+(-?\d+(?:\.\d+)?)$/;
  const match = trimmed.match(regex);
  if (match) {
    const lat = parseFloat(match[1]);
    const lng = parseFloat(match[2]);
    if (!isNaN(lat) && !isNaN(lng)) {
      return { lat, lng };
    }
  }
  return null;
}

/**
 * Searches locations in India with throttling, caching, and local index fallback
 */
export async function searchLocationsInIndia(query: string): Promise<GeocodeResult[]> {
  const cleanQuery = query.trim();
  if (cleanQuery.length < 2) return [];

  // 1. Check if user typed direct coordinates
  const coords = parseCoordinates(cleanQuery);
  if (coords) {
    if (isWithinIndiaBounds(coords.lat, coords.lng)) {
      return [
        {
          displayName: `Coordinate Point (${coords.lat.toFixed(4)}°N, ${coords.lng.toFixed(4)}°E)`,
          name: `Point ${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`,
          latitude: coords.lat,
          longitude: coords.lng,
          source: 'Coordinate Input'
        }
      ];
    } else {
      throw new Error('Specified coordinates fall outside India geographic boundaries.');
    }
  }

  const cacheKey = cleanQuery.toLowerCase();
  if (geocodeCache.has(cacheKey)) {
    return geocodeCache.get(cacheKey)!;
  }

  // 2. Query local 200 sites index first for instant matching
  const localMatches = searchLocalSitesIndex(cleanQuery);

  // 3. Throttle and query Nominatim for wider geographic search
  const now = Date.now();
  const timeSinceLast = now - lastRequestTime;
  if (timeSinceLast < NOMINATIM_MIN_INTERVAL_MS) {
    await new Promise((resolve) => setTimeout(resolve, NOMINATIM_MIN_INTERVAL_MS - timeSinceLast));
  }
  lastRequestTime = Date.now();

  try {
    const endpoint = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
      cleanQuery
    )}&format=json&countrycodes=in&limit=6&addressdetails=1`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4500);

    const response = await fetch(endpoint, {
      signal: controller.signal,
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'GeoRenewAI-Platform/1.0 (educational research; contact@georenew.local)'
      }
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      const onlineResults: GeocodeResult[] = [];

      for (const item of data) {
        const lat = parseFloat(item.lat);
        const lng = parseFloat(item.lon);

        if (isWithinIndiaBounds(lat, lng)) {
          const address = item.address || {};
          const district = address.county || address.state_district || address.district;
          const state = address.state;

          onlineResults.push({
            displayName: item.display_name,
            name: item.name || cleanQuery,
            state: state,
            district: district,
            latitude: lat,
            longitude: lng,
            source: 'Nominatim Live'
          });
        }
      }

      // Merge online and local results without duplicates
      const merged = mergeResults(localMatches, onlineResults);
      geocodeCache.set(cacheKey, merged);
      return merged;
    }
  } catch (err) {
    // Nominatim failed (rate limited, network offline, etc.) -> use local index seamlessly
    console.warn('Nominatim search failed, falling back to local index:', err);
  }

  geocodeCache.set(cacheKey, localMatches);
  return localMatches;
}

/**
 * Searches the preloaded 200 Indian sites by name, state, or district
 */
export function searchLocalSitesIndex(query: string): GeocodeResult[] {
  const lower = query.toLowerCase();
  const matches: GeocodeResult[] = [];

  for (const s of siteAssessmentsData) {
    if (
      s.name.toLowerCase().includes(lower) ||
      s.district.toLowerCase().includes(lower) ||
      s.state.toLowerCase().includes(lower)
    ) {
      matches.push({
        displayName: `${s.name}, ${s.district}, ${s.state}`,
        name: s.name,
        state: s.state,
        district: s.district,
        latitude: s.latitude,
        longitude: s.longitude,
        source: 'Local Index'
      });
      if (matches.length >= 8) break;
    }
  }

  return matches;
}

/**
 * Reverse geocodes coordinates to a human-readable location name
 */
export async function reverseGeocodeIndia(lat: number, lng: number): Promise<string> {
  if (!isWithinIndiaBounds(lat, lng)) {
    return 'Location outside India';
  }

  try {
    const endpoint = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);

    const response = await fetch(endpoint, {
      signal: controller.signal,
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'GeoRenewAI-Platform/1.0'
      }
    });
    clearTimeout(timeout);

    if (response.ok) {
      const data = await response.json();
      if (data.display_name) {
        return data.display_name;
      }
    }
  } catch {
    // fallback
  }

  // Fallback to nearest site name
  return `Point (${lat.toFixed(3)}°N, ${lng.toFixed(3)}°E)`;
}

function mergeResults(local: GeocodeResult[], online: GeocodeResult[]): GeocodeResult[] {
  const combined = [...local];
  for (const on of online) {
    const exists = combined.some(
      (c) => Math.abs(c.latitude - on.latitude) < 0.05 && Math.abs(c.longitude - on.longitude) < 0.05
    );
    if (!exists) {
      combined.push(on);
    }
  }
  return combined.slice(0, 8);
}
