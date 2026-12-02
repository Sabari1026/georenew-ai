// Global Geocoding Service: Open-Meteo Geocoding + Global Nominatim Reverse/Address Search + Coordinate Parser + Geolocation
import { GlobalLocation, SiteAssessment } from '../types';
import { siteAssessmentsData } from '../data/siteAssessmentsData';
import { isValidCoordinate, normalizeLongitude } from '../utils/dataValidation';
import { deduplicateInFlight, fetchJsonWithRetry, getCachedEntry, setCachedEntry } from '../utils/locationCache';

export interface GeocodeResult {
  id: string;
  displayName: string;
  name: string;
  country: string;
  countryCode?: string;
  adminRegion?: string;
  district?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
  elevationM?: number;
  source: 'Open-Meteo Geocoding' | 'Nominatim Global' | 'Coordinate Input' | 'Curated Atlas';
  benchmarkSite?: SiteAssessment;
}

const GEOCODE_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
let lastNominatimCall = 0;
const NOMINATIM_MIN_INTERVAL_MS = 1100;

/**
 * Parses global coordinate strings such as:
 * "25.2048, 55.2708", "-33.8688 151.2093", "25.2048° N, 55.2708° E", "33.9249°S, 18.4241°E"
 */
export function parseCoordinates(query: string): { lat: number; lng: number } | null {
  const trimmed = query.trim();

  // Pattern 1: signed decimal numbers separated by comma or whitespace
  const decimalRegex = /^(-?\d+(?:\.\d+)?)\s*°?\s*([NS])?[,\s]+(-?\d+(?:\.\d+)?)\s*°?\s*([EW])?$/i;
  const match = trimmed.match(decimalRegex);
  if (!match) return null;

  let lat = parseFloat(match[1]);
  const latHem = match[2]?.toUpperCase();
  let lng = parseFloat(match[3]);
  const lngHem = match[4]?.toUpperCase();

  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;

  if (latHem === 'S') lat = -Math.abs(lat);
  else if (latHem === 'N') lat = Math.abs(lat);

  if (lngHem === 'W') lng = -Math.abs(lng);
  else if (lngHem === 'E') lng = Math.abs(lng);

  lng = normalizeLongitude(lng);

  if (!isValidCoordinate(lat, lng)) return null;
  return { lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)) };
}

interface OpenMeteoGeocodeResponse {
  results?: Array<{
    id: number;
    name: string;
    latitude: number;
    longitude: number;
    elevation?: number;
    feature_code?: string;
    population?: number;
    country_code?: string;
    country?: string;
    admin1?: string;
    admin2?: string;
    timezone?: string;
  }>;
}

interface NominatimSearchItem {
  place_id: number;
  display_name: string;
  name?: string;
  lat: string;
  lon: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    county?: string;
    state_district?: string;
    state?: string;
    region?: string;
    country?: string;
    country_code?: string;
  };
}

/**
 * Searches anywhere in the world using Open-Meteo Geocoding API with Nominatim fallback for addresses.
 */
export async function searchLocationsGlobal(
  query: string,
  signal?: AbortSignal
): Promise<GeocodeResult[]> {
  const cleanQuery = query.trim();
  if (cleanQuery.length < 2) return [];

  // 1. Direct coordinate parsing
  const coords = parseCoordinates(cleanQuery);
  if (coords) {
    const rev = await reverseGeocodeGlobal(coords.lat, coords.lng, signal);
    return [
      {
        id: `COORD-${coords.lat.toFixed(4)}-${coords.lng.toFixed(4)}`,
        displayName: rev.displayName,
        name: rev.name,
        country: rev.country,
        countryCode: rev.countryCode,
        adminRegion: rev.adminRegion,
        district: rev.district,
        latitude: coords.lat,
        longitude: coords.lng,
        source: 'Coordinate Input'
      }
    ];
  }

  const cacheKey = `geocode_global_${cleanQuery.toLowerCase()}`;
  const cached = await getCachedEntry<GeocodeResult[]>(cacheKey);
  if (cached) {
    return cached.value;
  }

  return deduplicateInFlight(cacheKey, async () => {
    const results: GeocodeResult[] = [];

    // 2. Primary Global API: Open-Meteo Geocoding (handles cities, states, countries, regions globally)
    // Open-Meteo expects place name without comma-separated country, so pass primary token if comma is present
    const omQueryName = cleanQuery.includes(',') ? cleanQuery.split(',')[0].trim() : cleanQuery;
    const countryFilterHint = cleanQuery.includes(',')
      ? cleanQuery.split(',').slice(1).join(',').trim().toLowerCase()
      : '';

    try {
      const omUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        omQueryName
      )}&count=12&language=en&format=json`;
      const omData = await fetchJsonWithRetry<OpenMeteoGeocodeResponse>(omUrl, {
        timeoutMs: 6000,
        retries: 1,
        signal
      });

      if (omData?.results) {
        const sorted = [...omData.results].sort((a, b) => {
          const aMatchesHint =
            countryFilterHint &&
            ((a.country || '').toLowerCase().includes(countryFilterHint) ||
              (a.country_code || '').toLowerCase() === countryFilterHint ||
              (a.admin1 || '').toLowerCase().includes(countryFilterHint));
          const bMatchesHint =
            countryFilterHint &&
            ((b.country || '').toLowerCase().includes(countryFilterHint) ||
              (b.country_code || '').toLowerCase() === countryFilterHint ||
              (b.admin1 || '').toLowerCase().includes(countryFilterHint));
          if (aMatchesHint !== bMatchesHint) return aMatchesHint ? -1 : 1;

          const aWeight = (a.population || 0) + (a.feature_code === 'ADM1' || a.feature_code === 'PCLI' ? 5000000 : 0);
          const bWeight = (b.population || 0) + (b.feature_code === 'ADM1' || b.feature_code === 'PCLI' ? 5000000 : 0);
          return bWeight - aWeight;
        });

        for (const item of sorted) {
          if (!isValidCoordinate(item.latitude, item.longitude)) continue;
          const parts = [item.name, item.admin1, item.country].filter(Boolean);
          results.push({
            id: `OM-${item.id}`,
            displayName: parts.join(', '),
            name: item.name,
            country: item.country || 'International',
            countryCode: item.country_code,
            adminRegion: item.admin1,
            district: item.admin2,
            latitude: item.latitude,
            longitude: item.longitude,
            timezone: item.timezone,
            elevationM: item.elevation,
            source: 'Open-Meteo Geocoding'
          });
        }
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') throw err;
    }

    // 3. Fallback / Supplement with Global Nominatim if few results or comma-qualified region/address query
    if ((results.length < 3 || cleanQuery.includes(',')) && !signal?.aborted) {
      try {
        const now = Date.now();
        const waitMs = NOMINATIM_MIN_INTERVAL_MS - (now - lastNominatimCall);
        if (waitMs > 0) {
          await new Promise((res) => setTimeout(res, waitMs));
        }
        lastNominatimCall = Date.now();

        const nomUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
          cleanQuery
        )}&format=json&limit=6&addressdetails=1&accept-language=en`;
        const nomData = await fetchJsonWithRetry<NominatimSearchItem[]>(nomUrl, {
          timeoutMs: 5500,
          retries: 1,
          signal,
          headers: { Accept: 'application/json' }
        });

        for (const item of nomData || []) {
          const lat = parseFloat(item.lat);
          const lng = parseFloat(item.lon);
          if (!isValidCoordinate(lat, lng)) continue;

          const addr = item.address || {};
          const shortName =
            item.name ||
            addr.city ||
            addr.town ||
            addr.village ||
            addr.state ||
            addr.country ||
            cleanQuery;
          const country = addr.country || 'International';
          const adminRegion = addr.state || addr.region;
          const district = addr.county || addr.state_district;

          const duplicate = results.some(
            (r) => Math.abs(r.latitude - lat) < 0.08 && Math.abs(r.longitude - lng) < 0.08
          );
          if (!duplicate) {
            results.push({
              id: `NOM-${item.place_id}`,
              displayName: item.display_name,
              name: shortName,
              country,
              countryCode: addr.country_code?.toUpperCase(),
              adminRegion,
              district,
              latitude: lat,
              longitude: lng,
              source: 'Nominatim Global'
            });
          }
        }
      } catch (err: any) {
        if (err?.name === 'AbortError') throw err;
      }
    }

    // 4. Local curated atlas matches (kept as supplementary benchmark matches, never exclusive)
    const atlasMatches = searchLocalAtlasIndex(cleanQuery);
    for (const am of atlasMatches) {
      const duplicate = results.some(
        (r) => Math.abs(r.latitude - am.latitude) < 0.08 && Math.abs(r.longitude - am.longitude) < 0.08
      );
      if (!duplicate) {
        results.push(am);
      }
    }

    const finalResults = results.slice(0, 10);
    if (finalResults.length > 0) {
      await setCachedEntry(cacheKey, finalResults, GEOCODE_CACHE_TTL_MS);
    }
    return finalResults;
  });
}

export function searchLocalAtlasIndex(query: string): GeocodeResult[] {
  const lower = query.toLowerCase();
  const matches: GeocodeResult[] = [];
  for (const s of siteAssessmentsData) {
    if (
      s.name.toLowerCase().includes(lower) ||
      s.district.toLowerCase().includes(lower) ||
      s.state.toLowerCase().includes(lower)
    ) {
      matches.push({
        id: s.id,
        displayName: `${s.name}, ${s.district}, ${s.state}, India`,
        name: s.name,
        country: s.country || 'India',
        countryCode: 'IN',
        adminRegion: s.state,
        district: s.district,
        latitude: s.latitude,
        longitude: s.longitude,
        elevationM: s.elevationM,
        source: 'Curated Atlas',
        benchmarkSite: s
      });
      if (matches.length >= 4) break;
    }
  }
  return matches;
}

export interface ReverseGeocodeInfo {
  name: string;
  displayName: string;
  country: string;
  countryCode?: string;
  adminRegion?: string;
  district?: string;
}

/**
 * Reverse geocodes any global coordinate via Nominatim with caching & graceful ocean/remote fallback.
 */
export async function reverseGeocodeGlobal(
  lat: number,
  lng: number,
  signal?: AbortSignal
): Promise<ReverseGeocodeInfo> {
  const normLng = normalizeLongitude(lng);
  const fallbackName = `Point (${lat.toFixed(3)}°, ${normLng.toFixed(3)}°)`;
  const fallback: ReverseGeocodeInfo = {
    name: fallbackName,
    displayName: fallbackName,
    country: 'Unspecified / Offshore',
    adminRegion: undefined,
    district: undefined
  };

  if (!isValidCoordinate(lat, normLng)) return fallback;

  const cacheKey = `revgeo_${lat.toFixed(3)}_${normLng.toFixed(3)}`;
  const cached = await getCachedEntry<ReverseGeocodeInfo>(cacheKey);
  if (cached) return cached.value;

  try {
    const now = Date.now();
    const waitMs = NOMINATIM_MIN_INTERVAL_MS - (now - lastNominatimCall);
    if (waitMs > 0) {
      await new Promise((res) => setTimeout(res, waitMs));
    }
    lastNominatimCall = Date.now();

    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat.toFixed(
      5
    )}&lon=${normLng.toFixed(5)}&format=json&accept-language=en&zoom=10`;
    const data = await fetchJsonWithRetry<{
      display_name?: string;
      name?: string;
      error?: string;
      address?: {
        city?: string;
        town?: string;
        village?: string;
        municipality?: string;
        county?: string;
        state_district?: string;
        state?: string;
        region?: string;
        country?: string;
        country_code?: string;
      };
    }>(url, {
      timeoutMs: 4500,
      retries: 1,
      signal,
      headers: { Accept: 'application/json' }
    });

    if (data && !data.error && data.address) {
      const a = data.address;
      const cityOrPlace =
        data.name || a.city || a.town || a.village || a.municipality || a.county || a.state || fallbackName;
      const country = a.country || 'Unspecified';
      const adminRegion = a.state || a.region;
      const district = a.county || a.state_district;

      const info: ReverseGeocodeInfo = {
        name: cityOrPlace,
        displayName: data.display_name || [cityOrPlace, adminRegion, country].filter(Boolean).join(', '),
        country,
        countryCode: a.country_code?.toUpperCase(),
        adminRegion,
        district
      };
      await setCachedEntry(cacheKey, info, GEOCODE_CACHE_TTL_MS);
      return info;
    }
  } catch (err: any) {
    if (err?.name === 'AbortError') throw err;
  }

  return fallback;
}

export function geocodeResultToGlobalLocation(item: GeocodeResult): GlobalLocation {
  return {
    id: item.id || `GLOBAL-${item.latitude.toFixed(4)}-${item.longitude.toFixed(4)}`,
    name: item.name,
    displayName: item.displayName,
    country: item.country,
    countryCode: item.countryCode,
    adminRegion: item.adminRegion,
    district: item.district,
    latitude: item.latitude,
    longitude: item.longitude,
    timezone: item.timezone,
    source: item.source,
    isBenchmark: Boolean(item.benchmarkSite),
    benchmarkSite: item.benchmarkSite
  };
}

/**
 * Browser geolocation helper for "Use My Current Location".
 */
export function detectCurrentBrowserLocation(): Promise<GlobalLocation> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Browser geolocation is not supported in this environment.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lng = normalizeLongitude(pos.coords.longitude);
        try {
          const rev = await reverseGeocodeGlobal(lat, lng);
          resolve({
            id: `MYLOC-${lat.toFixed(4)}-${lng.toFixed(4)}`,
            name: rev.name,
            displayName: rev.displayName,
            country: rev.country,
            countryCode: rev.countryCode,
            adminRegion: rev.adminRegion,
            district: rev.district,
            latitude: lat,
            longitude: lng,
            source: 'Browser Geolocation'
          });
        } catch {
          resolve({
            id: `MYLOC-${lat.toFixed(4)}-${lng.toFixed(4)}`,
            name: `My Location (${lat.toFixed(3)}°, ${lng.toFixed(3)}°)`,
            displayName: `My Location (${lat.toFixed(3)}°, ${lng.toFixed(3)}°)`,
            country: 'Detected Coordinates',
            latitude: lat,
            longitude: lng,
            source: 'Browser Geolocation'
          });
        }
      },
      (err) => {
        reject(new Error(err.message || 'Location permission denied or unavailable.'));
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
    );
  });
}
