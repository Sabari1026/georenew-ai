// OpenStreetMap Overpass Infrastructure Screening Service (throttled & cached)
import { OsmInfrastructureData } from '../types';
import {
  deduplicateInFlight,
  getCachedEntry,
  setCachedEntry
} from '../utils/locationCache';
import { calculateHaversineDistanceKm } from '../data/assessmentEngine';
import { safeRound } from '../utils/dataValidation';

const OVERPASS_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
let lastOverpassRequestAt = 0;
const OVERPASS_MIN_INTERVAL_MS = 2500;

interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface OverpassResponse {
  elements?: OverpassElement[];
}

/**
 * Fetches nearby roads, settlements, industrial areas, power infrastructure, and water bodies
 * from OpenStreetMap Overpass API with strict throttling and caching.
 */
export async function fetchOsmInfrastructure(
  latitude: number,
  longitude: number,
  signal?: AbortSignal
): Promise<OsmInfrastructureData> {
  const cacheKey = `osm_infra_${latitude.toFixed(2)}_${longitude.toFixed(2)}`;
  const cached = await getCachedEntry<OsmInfrastructureData>(cacheKey, false);
  if (cached) {
    return {
      ...cached.value,
      provenance: { ...cached.value.provenance, cached: true }
    };
  }

  return deduplicateInFlight(cacheKey, async () => {
    const now = Date.now();
    const waitMs = OVERPASS_MIN_INTERVAL_MS - (now - lastOverpassRequestAt);
    if (waitMs > 0) {
      await new Promise((res) => setTimeout(res, waitMs));
    }
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    lastOverpassRequestAt = Date.now();

    const query = `
      [out:json][timeout:8];
      (
        way["highway"~"motorway|trunk|primary|secondary|tertiary"](around:6000,${latitude.toFixed(4)},${longitude.toFixed(4)});
        node["place"~"city|town|village"](around:12000,${latitude.toFixed(4)},${longitude.toFixed(4)});
        way["landuse"="industrial"](around:10000,${latitude.toFixed(4)},${longitude.toFixed(4)});
        node["power"~"substation|plant"](around:15000,${latitude.toFixed(4)},${longitude.toFixed(4)});
        way["power"~"substation|line"](around:15000,${latitude.toFixed(4)},${longitude.toFixed(4)});
        way["natural"="water"](around:6000,${latitude.toFixed(4)},${longitude.toFixed(4)});
      );
      out center 60;
    `.trim();

    const controller = new AbortController();
    const onAbort = () => controller.abort();
    signal?.addEventListener('abort', onAbort, { once: true });
    const timeoutId = setTimeout(() => controller.abort(), 9000);

    try {
      const response = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      signal?.removeEventListener('abort', onAbort);

      if (!response.ok) {
        throw new Error(`Overpass API HTTP ${response.status}`);
      }

      const json = (await response.json()) as OverpassResponse;
      const elements = json.elements || [];

      let minRoad = Infinity;
      let minSettlement = Infinity;
      let minPower = Infinity;
      let minWater = Infinity;
      let minIndustrial = Infinity;

      let roadCount = 0;
      let settlementCount = 0;
      let powerCount = 0;
      let waterCount = 0;
      let industrialCount = 0;

      for (const el of elements) {
        const elLat = el.lat ?? el.center?.lat;
        const elLng = el.lon ?? el.center?.lon;
        if (typeof elLat !== 'number' || typeof elLng !== 'number') continue;

        const dist = calculateHaversineDistanceKm(latitude, longitude, elLat, elLng);
        const tags = el.tags || {};

        if (tags.highway) {
          roadCount++;
          if (dist < minRoad) minRoad = dist;
        }
        if (tags.place) {
          settlementCount++;
          if (dist < minSettlement) minSettlement = dist;
        }
        if (tags.power) {
          powerCount++;
          if (dist < minPower) minPower = dist;
        }
        if (tags.natural === 'water') {
          waterCount++;
          if (dist < minWater) minWater = dist;
        }
        if (tags.landuse === 'industrial') {
          industrialCount++;
          if (dist < minIndustrial) minIndustrial = dist;
        }
      }

      const nearestRoadKm = Number.isFinite(minRoad) ? safeRound(minRoad, 1) : null;
      const nearestSettlementKm = Number.isFinite(minSettlement) ? safeRound(minSettlement, 1) : null;
      const nearestPowerInfraKm = Number.isFinite(minPower) ? safeRound(minPower, 1) : null;
      const nearestWaterBodyKm = Number.isFinite(minWater) ? safeRound(minWater, 1) : null;
      const nearestIndustrialKm = Number.isFinite(minIndustrial) ? safeRound(minIndustrial, 1) : null;

      const summaryParts: string[] = [];
      if (nearestRoadKm !== null) summaryParts.push(`Road ~${nearestRoadKm} km`);
      if (nearestPowerInfraKm !== null) summaryParts.push(`Power infra ~${nearestPowerInfraKm} km`);
      if (nearestSettlementKm !== null) summaryParts.push(`Settlement ~${nearestSettlementKm} km`);
      if (nearestWaterBodyKm !== null) summaryParts.push(`Water ~${nearestWaterBodyKm} km`);

      const result: OsmInfrastructureData = {
        nearestRoadKm,
        nearestSettlementKm,
        nearestPowerInfraKm,
        nearestWaterBodyKm,
        nearestIndustrialKm,
        roadCount,
        powerFeatureCount: powerCount,
        settlementCount,
        waterFeatureCount: waterCount,
        industrialCount,
        summaryText:
          summaryParts.length > 0
            ? summaryParts.join(' • ')
            : 'No mapped roads, settlements, or grid lines within 6–15 km radius.',
        provenance: {
          status: 'LIVE DATA',
          source: 'OpenStreetMap Overpass API',
          retrievedAt: new Date().toISOString(),
          cached: false,
          note: 'Screened 6 km (roads/water), 10 km (industrial), 12 km (settlements), 15 km (power).'
        }
      };

      await setCachedEntry(cacheKey, result, OVERPASS_CACHE_TTL_MS);
      return result;
    } catch (err: any) {
      clearTimeout(timeoutId);
      signal?.removeEventListener('abort', onAbort);
      if (err?.name === 'AbortError' && signal?.aborted) throw err;

      const expired = await getCachedEntry<OsmInfrastructureData>(cacheKey, true);
      if (expired) {
        return {
          ...expired.value,
          provenance: { ...expired.value.provenance, cached: true }
        };
      }

      return {
        nearestRoadKm: null,
        nearestSettlementKm: null,
        nearestPowerInfraKm: null,
        nearestWaterBodyKm: null,
        nearestIndustrialKm: null,
        roadCount: 0,
        powerFeatureCount: 0,
        settlementCount: 0,
        waterFeatureCount: 0,
        industrialCount: 0,
        summaryText: 'OSM Overpass infrastructure lookup unavailable (rate-limited or offline).',
        provenance: {
          status: 'UNAVAILABLE',
          source: 'OpenStreetMap Overpass API',
          retrievedAt: null,
          note: err?.message || 'Overpass query failed or timed out.'
        }
      };
    }
  });
}
