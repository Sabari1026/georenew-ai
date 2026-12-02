// Global Elevation & Terrain Slope/Aspect Service via Open-Meteo Elevation API (Copernicus DEM 90m)
import { ElevationTerrainData, SlopeCategory } from '../types';
import {
  deduplicateInFlight,
  fetchJsonWithRetry,
  getCachedEntry,
  setCachedEntry
} from '../utils/locationCache';
import { degToCompassLabel } from '../utils/unitConversions';
import { normalizeLongitude, safeRound } from '../utils/dataValidation';

const ELEVATION_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

interface OpenMeteoElevationResponse {
  elevation?: number[];
}

function classifySlope(slopeDeg: number): SlopeCategory {
  if (slopeDeg < 2) return 'flat-under-2deg';
  if (slopeDeg < 5) return 'gentle-2-5deg';
  if (slopeDeg < 10) return 'moderate-5-10deg';
  return 'steep-over-10deg';
}

/**
 * Queries Copernicus DEM GLO-90 via Open-Meteo Elevation API at center + 4 cardinal neighbors (~111m offset)
 * to derive true terrain elevation, slope gradient (degrees), and terrain aspect.
 * Marks terrain unavailable if retrieval fails rather than inventing elevation or slope.
 */
export async function fetchElevationAndTerrain(
  latitude: number,
  longitude: number,
  signal?: AbortSignal
): Promise<ElevationTerrainData> {
  const normLng = normalizeLongitude(longitude);
  const cacheKey = `elev_dem_${latitude.toFixed(3)}_${normLng.toFixed(3)}`;
  const cached = await getCachedEntry<ElevationTerrainData>(cacheKey, false);
  if (cached) {
    return {
      ...cached.value,
      provenance: { ...cached.value.provenance, cached: true }
    };
  }

  return deduplicateInFlight(cacheKey, async () => {
    const dLat = 0.001; // ~111m
    const cosLat = Math.max(0.2, Math.cos((latitude * Math.PI) / 180));
    const dLng = 0.001 / cosLat;

    const lats = [
      latitude,
      Math.min(89.99, latitude + dLat),
      Math.max(-89.99, latitude - dLat),
      latitude,
      latitude
    ].map((v) => v.toFixed(5));

    const lngs = [
      normLng,
      normLng,
      normLng,
      normalizeLongitude(normLng + dLng),
      normalizeLongitude(normLng - dLng)
    ].map((v) => v.toFixed(5));

    const url = `https://api.open-meteo.com/v1/elevation?latitude=${lats.join(',')}&longitude=${lngs.join(',')}`;

    try {
      const res = await fetchJsonWithRetry<OpenMeteoElevationResponse>(url, {
        timeoutMs: 6500,
        retries: 1,
        signal
      });

      const elev = res?.elevation;
      if (!elev || elev.length < 5 || typeof elev[0] !== 'number' || !Number.isFinite(elev[0])) {
        throw new Error('Incomplete DEM elevation array');
      }

      const [zC, zN, zS, zE, zW] = elev;
      // Finite difference gradients in m/m over 222.4 m span
      const runMeters = 222.4;
      const dzDy = (zN - zS) / runMeters;
      const dzDx = (zE - zW) / runMeters;
      const slopeRad = Math.atan(Math.sqrt(dzDx * dzDx + dzDy * dzDy));
      const slopeDeg = safeRound((slopeRad * 180) / Math.PI, 1) ?? 0;

      // Aspect (direction of steepest descent)
      let aspectDeg: number | null = null;
      if (slopeDeg > 0.2) {
        const rawAspect = (Math.atan2(-dzDx, -dzDy) * 180) / Math.PI;
        aspectDeg = Math.round((rawAspect + 360) % 360);
      }

      // Heuristic check: flat 0m across all 5 points often indicates open sea/ocean in DEM
      const isOcean = zC <= 0 && zN <= 0 && zS <= 0 && zE <= 0 && zW <= 0;

      const result: ElevationTerrainData = {
        elevationM: Math.round(zC),
        slopeDegrees: slopeDeg,
        slopeCategory: classifySlope(slopeDeg),
        aspectDegrees: aspectDeg,
        aspectLabel: aspectDeg !== null ? degToCompassLabel(aspectDeg) : 'Flat / Omnidirectional',
        isLikelyWaterOrOcean: isOcean,
        provenance: {
          status: 'MODELLED ESTIMATE',
          source: 'Open-Meteo Elevation API (Copernicus DEM 90m)',
          retrievedAt: new Date().toISOString(),
          cached: false,
          note: 'Slope and aspect derived via 5-point ~111m finite-difference stencil.'
        }
      };

      await setCachedEntry(cacheKey, result, ELEVATION_CACHE_TTL_MS);
      return result;
    } catch (err: any) {
      if (err?.name === 'AbortError' && signal?.aborted) throw err;

      const expired = await getCachedEntry<ElevationTerrainData>(cacheKey, true);
      if (expired) {
        return {
          ...expired.value,
          provenance: { ...expired.value.provenance, cached: true }
        };
      }

      return {
        elevationM: null,
        slopeDegrees: null,
        slopeCategory: 'unavailable',
        aspectDegrees: null,
        aspectLabel: null,
        isLikelyWaterOrOcean: false,
        provenance: {
          status: 'UNAVAILABLE',
          source: 'Open-Meteo Elevation API (Copernicus DEM)',
          retrievedAt: null,
          note: 'Elevation and terrain slope could not be retrieved.'
        }
      };
    }
  });
}
